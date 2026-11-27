// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Parley, IAgentId} from "../src/Parley.sol";
import {MockAgentId} from "./utils/MockAgentId.sol";

contract Handler is Test {
    Parley public parley;
    MockAgentId public registry;

    address[] public actors;
    string[] public names;

    uint256 public entered;
    uint256 public dueled;
    mapping(bytes32 => uint72) public lastGenome;
    mapping(bytes32 => uint256) public changes;
    bool public duelMismatch;
    bool public strangerGotIn;

    constructor(Parley parley_, MockAgentId registry_) {
        parley = parley_;
        registry = registry_;
        string[8] memory pool = ["ada", "bayo", "chidi", "dupe", "efe", "femi", "gozie", "hauwa"];
        for (uint256 i; i < 12; ++i) {
            address a = address(uint160(0x1000 + i));
            actors.push(a);
            if (i < 8) {
                registry.set(a, pool[i]);
                names.push(pool[i]);
            }
        }
    }

    function nameCount() external view returns (uint256) {
        return names.length;
    }

    function enter(uint256 who, uint72 genome) external {
        address actor = actors[who % actors.length];
        string memory name = registry.handleOf(actor);
        vm.prank(actor);
        try parley.enter(genome) {
            if (bytes(name).length == 0) strangerGotIn = true;
            bytes32 key = keccak256(bytes(name));
            lastGenome[key] = genome;
            changes[key] += 1;
            entered += 1;
        } catch {}
    }

    function duel(uint256 who, uint256 rival) external {
        address actor = actors[who % actors.length];
        string memory mine = registry.handleOf(actor);
        string memory theirs = names[rival % names.length];
        uint72 a = parley.seatOf(mine).genome;
        uint72 b = parley.seatOf(theirs).genome;
        vm.prank(actor);
        try parley.duel(theirs) returns (uint16 x, uint16 y) {
            if (bytes(mine).length == 0) strangerGotIn = true;
            (uint16 ex, uint16 ey) = parley.play(a, b);
            if (x != ex || y != ey) duelMismatch = true;
            dueled += 1;
        } catch {}
    }

    // a name can move to a new wallet; the seat must follow it
    function rehome(uint256 from, uint256 to) external {
        address a = actors[from % actors.length];
        address b = actors[to % actors.length];
        string memory name = registry.handleOf(a);
        if (bytes(name).length == 0 || bytes(registry.handleOf(b)).length != 0) return;
        registry.set(a, "");
        registry.set(b, name);
    }

    function wait(uint32 secs) external {
        skip(bound(secs, 1, 3 days));
    }
}

contract ParleyInvariantTest is Test {
    uint256 constant HOUSE = 8;

    MockAgentId registry;
    Parley parley;
    Handler handler;

    function setUp() public {
        registry = new MockAgentId();
        parley = new Parley(IAgentId(address(registry)));
        handler = new Handler(parley, registry);
        registry = handler.registry();
        targetContract(address(handler));
    }

    function invariant_OneSeatPerName() public view {
        uint256 n = parley.seats();
        assertLe(n, HOUSE + handler.nameCount());
        for (uint256 i; i < n; ++i) {
            bytes32 key = parley.keys(i);
            string memory name = parley.nameOf(key);
            assertEq(keccak256(bytes(name)), key);
            Parley.Seat memory s = parley.seatOf(name);
            assertTrue(s.seated);
            assertEq(s.index, i);
            assertEq(s.house, i < HOUSE);
        }
    }

    function invariant_SeatsHoldTheLatestMove() public view {
        uint256 n = handler.nameCount();
        uint256 total = HOUSE;
        for (uint256 i; i < n; ++i) {
            string memory name = handler.names(i);
            bytes32 key = keccak256(bytes(name));
            Parley.Seat memory s = parley.seatOf(name);
            assertEq(s.changes, handler.changes(key));
            assertEq(s.seated, handler.changes(key) > 0);
            if (s.seated) assertEq(s.genome, handler.lastGenome(key));
            assertLt(s.genome, uint256(1) << 70);
            total += s.changes;
        }
        assertEq(parley.moveCount(), total);
        assertEq(handler.entered() + HOUSE, total);
    }

    function invariant_MoveLogReplaysToCurrentState() public view {
        uint256 seats = parley.seats();
        uint72[] memory replayed = new uint72[](seats);
        Parley.Move[] memory log = parley.moves(0, type(uint256).max);
        uint40 clock;
        for (uint256 i; i < log.length; ++i) {
            assertGe(log[i].at, clock);
            clock = log[i].at;
            replayed[log[i].seat] = log[i].genome;
        }
        (, uint72[] memory genomes,,) = parley.table(0, type(uint256).max);
        for (uint256 i; i < seats; ++i) {
            assertEq(replayed[i], genomes[i]);
        }
    }

    function invariant_HouseSeatsNeverChange() public view {
        assertEq(parley.seatOf("house/always-cooperate").genome, 0);
        assertEq(parley.seatOf("house/always-defect").genome, type(uint64).max);
        (string[] memory names,,,) = parley.table(0, HOUSE);
        for (uint256 i; i < HOUSE; ++i) {
            assertEq(parley.seatOf(names[i]).changes, 1);
        }
    }

    function invariant_OnlyNamesAct() public view {
        assertFalse(handler.strangerGotIn());
    }

    function invariant_DuelsMatchTheReferee() public view {
        assertFalse(handler.duelMismatch());
        assertEq(parley.duelCount(), handler.dueled());
        Parley.Duel[] memory log = parley.duels(0, type(uint256).max);
        uint256 seats = parley.seats();
        for (uint256 i; i < log.length; ++i) {
            assertLt(log[i].challenger, seats);
            assertLt(log[i].rival, seats);
            assertTrue(log[i].challenger != log[i].rival);
            assertGe(log[i].challenger, HOUSE);
        }
    }

    function invariant_HoldsNoFunds() public view {
        assertEq(address(parley).balance, 0);
    }
}
