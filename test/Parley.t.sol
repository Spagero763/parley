// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Parley, IAgentId} from "../src/Parley.sol";
import {MockAgentId} from "./utils/MockAgentId.sol";
import {Reference} from "./utils/Reference.sol";

contract ParleyTest is Test {
    MockAgentId registry;
    Parley parley;

    address ada = makeAddr("ada");
    address bayo = makeAddr("bayo");
    address stranger = makeAddr("stranger");

    uint72 constant ALLC = 0;
    uint72 constant ALLD = type(uint64).max;
    uint256 constant HOUSE = 8;

    event Entered(bytes32 indexed key, string name, uint72 genome, uint32 seat);
    event Dueled(bytes32 indexed challenger, bytes32 indexed rival, uint16 challengerScore, uint16 rivalScore);

    function setUp() public {
        registry = new MockAgentId();
        parley = new Parley(IAgentId(address(registry)));
        registry.set(ada, "ada");
        registry.set(bayo, "bayo");
    }

    function _genome(string memory name) internal view returns (uint72) {
        return parley.seatOf(name).genome;
    }

    function _match(string memory a, string memory b) internal view returns (uint256, uint256) {
        (uint16 x, uint16 y) = parley.play(_genome(a), _genome(b));
        return (x, y);
    }

    function test_HouseSeatsAreSeated() public view {
        assertEq(parley.seats(), HOUSE);
        assertEq(parley.moveCount(), HOUSE);
        (string[] memory names,,, bool[] memory house) = parley.table(0, 100);
        assertEq(names.length, HOUSE);
        assertEq(names[0], "house/always-cooperate");
        assertEq(names[7], "house/pavlov");
        for (uint256 i; i < HOUSE; ++i) {
            assertTrue(house[i]);
        }
    }

    function test_HouseStrategiesBehaveAsNamed() public view {
        (uint256 a, uint256 b) = _match("house/always-cooperate", "house/always-defect");
        assertEq(a, 0);
        assertEq(b, 1000);

        (a, b) = _match("house/tit-for-tat", "house/tit-for-tat");
        assertEq(a, 600);
        assertEq(b, 600);

        // one sucker round, then mutual defection
        (a, b) = _match("house/tit-for-tat", "house/always-defect");
        assertEq(a, 199);
        assertEq(b, 204);

        // the suspicious opener locks both into alternating retaliation
        (a, b) = _match("house/suspicious-tit-for-tat", "house/tit-for-tat");
        assertEq(a, 500);
        assertEq(b, 500);

        // forgiving one defection lets two tats recover where plain tit for tat cannot
        (a, b) = _match("house/suspicious-tit-for-tat", "house/tit-for-two-tats");
        assertEq(a, 5 + 199 * 3);
        assertEq(b, 199 * 3);

        // grim never forgives the opening defection
        (a, b) = _match("house/suspicious-tit-for-tat", "house/grim");
        assertEq(a, 5 + 0 + 198);
        assertEq(b, 0 + 5 + 198);

        // pavlov alternates against a pure defector
        (a, b) = _match("house/pavlov", "house/always-defect");
        assertEq(a, 100);
        assertEq(b, 600);

        (a, b) = _match("house/two-tits-for-tat", "house/always-defect");
        assertEq(a, 199);
        assertEq(b, 204);
    }

    function test_EnterSeatsTheName() public {
        vm.expectEmit();
        emit Entered(keccak256("ada"), "ada", 7, uint32(HOUSE));
        vm.prank(ada);
        uint32 seat = parley.enter(7);

        assertEq(seat, HOUSE);
        assertEq(parley.seats(), HOUSE + 1);
        assertEq(parley.nameOf(keccak256("ada")), "ada");
        Parley.Seat memory s = parley.seatOf("ada");
        assertTrue(s.seated);
        assertFalse(s.house);
        assertEq(s.genome, 7);
        assertEq(s.index, HOUSE);
        assertEq(s.changes, 1);
        assertEq(s.since, block.timestamp);
    }

    function test_ReenteringUpdatesTheSameSeat() public {
        vm.prank(ada);
        parley.enter(7);
        skip(1 hours);
        vm.prank(ada);
        uint32 seat = parley.enter(9);

        assertEq(seat, HOUSE);
        assertEq(parley.seats(), HOUSE + 1);
        Parley.Seat memory s = parley.seatOf("ada");
        assertEq(s.genome, 9);
        assertEq(s.changes, 2);
        assertEq(s.since, block.timestamp);
        assertEq(parley.moveCount(), HOUSE + 2);

        Parley.Move[] memory log = parley.moves(HOUSE, 10);
        assertEq(log.length, 2);
        assertEq(log[0].genome, 7);
        assertEq(log[1].genome, 9);
        assertEq(log[1].seat, HOUSE);
        assertEq(log[1].at, block.timestamp);
    }

    function test_SeatFollowsTheNameNotTheAddress() public {
        vm.prank(ada);
        parley.enter(7);
        address newWallet = makeAddr("ada-new");
        registry.set(ada, "");
        registry.set(newWallet, "ada");

        vm.prank(ada);
        vm.expectRevert(Parley.NoAgentId.selector);
        parley.enter(9);

        vm.prank(newWallet);
        assertEq(parley.enter(9), HOUSE);
        assertEq(parley.seats(), HOUSE + 1);
    }

    function test_RevertWhen_NoAgentId() public {
        vm.prank(stranger);
        vm.expectRevert(Parley.NoAgentId.selector);
        parley.enter(1);

        vm.prank(stranger);
        vm.expectRevert(Parley.NoAgentId.selector);
        parley.duel("ada");
    }

    function test_RevertWhen_GenomeTooWide() public {
        vm.prank(ada);
        vm.expectRevert(Parley.BadGenome.selector);
        parley.enter(uint72(1) << 70);

        vm.prank(ada);
        parley.enter((uint72(1) << 70) - 1);
    }

    function test_RevertWhen_Unchanged() public {
        vm.prank(ada);
        parley.enter(7);
        vm.prank(ada);
        vm.expectRevert(Parley.Unchanged.selector);
        parley.enter(7);
    }

    function test_RevertWhen_NameCollidesWithHouseSeat() public {
        registry.set(stranger, "house/grim");
        vm.prank(stranger);
        vm.expectRevert(Parley.HouseSeat.selector);
        parley.enter(1);
    }

    function test_DuelRecordsTheMatch() public {
        vm.prank(ada);
        parley.enter(ALLD);
        vm.prank(bayo);
        parley.enter(ALLC);

        vm.expectEmit();
        emit Dueled(keccak256("ada"), keccak256("bayo"), 1000, 0);
        vm.prank(ada);
        (uint16 mine, uint16 theirs) = parley.duel("bayo");
        assertEq(mine, 1000);
        assertEq(theirs, 0);

        Parley.Duel[] memory log = parley.duels(0, 10);
        assertEq(log.length, 1);
        assertEq(log[0].challenger, HOUSE);
        assertEq(log[0].rival, HOUSE + 1);
        assertEq(log[0].challengerScore, 1000);
        assertEq(log[0].rivalScore, 0);
        assertEq(log[0].at, block.timestamp);
    }

    function test_DuelAgainstHouse() public {
        vm.prank(ada);
        parley.enter(ALLD);
        vm.prank(ada);
        (uint16 mine, uint16 theirs) = parley.duel("house/tit-for-tat");
        assertEq(mine, 204);
        assertEq(theirs, 199);
    }

    function test_RevertWhen_DuelWithoutSeat() public {
        vm.prank(bayo);
        parley.enter(1);

        vm.prank(ada);
        vm.expectRevert(Parley.NotSeated.selector);
        parley.duel("bayo");

        vm.prank(bayo);
        vm.expectRevert(Parley.NotSeated.selector);
        parley.duel("ada");

        vm.prank(bayo);
        vm.expectRevert(Parley.NotSeated.selector);
        parley.duel("Bayo");
    }

    function test_RevertWhen_SelfDuel() public {
        vm.prank(ada);
        parley.enter(1);
        vm.prank(ada);
        vm.expectRevert(Parley.SelfDuel.selector);
        parley.duel("ada");
    }

    function test_TallySkipsSelfAndPaginates() public {
        vm.prank(ada);
        parley.enter(ALLD);
        vm.prank(bayo);
        parley.enter(ALLC);

        (uint256 all, uint256 matches) = parley.tally("ada", 0, type(uint256).max);
        assertEq(matches, HOUSE + 1);

        uint256 expected;
        (, uint72[] memory genomes,,) = parley.table(0, 100);
        for (uint256 i; i < genomes.length; ++i) {
            if (i == HOUSE) continue;
            (uint16 mine,) = parley.play(ALLD, genomes[i]);
            expected += mine;
        }
        assertEq(all, expected);

        (uint256 first, uint256 m1) = parley.tally("ada", 0, 4);
        (uint256 second, uint256 m2) = parley.tally("ada", 4, 100);
        assertEq(first + second, all);
        assertEq(m1 + m2, matches);

        (uint256 none, uint256 m0) = parley.tally("ada", 50, 10);
        assertEq(none, 0);
        assertEq(m0, 0);

        vm.expectRevert(Parley.NotSeated.selector);
        parley.tally("nobody", 0, 10);
    }

    function test_PagesClampToLength() public {
        vm.prank(ada);
        parley.enter(1);
        (string[] memory names,,,) = parley.table(HOUSE, 50);
        assertEq(names.length, 1);
        assertEq(names[0], "ada");
        (names,,,) = parley.table(HOUSE + 1, 50);
        assertEq(names.length, 0);
        (names,,,) = parley.table(500, type(uint256).max);
        assertEq(names.length, 0);
        assertEq(parley.moves(500, 5).length, 0);
        assertEq(parley.duels(0, 5).length, 0);
    }

    function test_SeatOfHolder() public {
        vm.prank(ada);
        parley.enter(11);
        (string memory name, Parley.Seat memory s) = parley.seatOfHolder(ada);
        assertEq(name, "ada");
        assertEq(s.genome, 11);
        (name, s) = parley.seatOfHolder(stranger);
        assertEq(bytes(name).length, 0);
        assertFalse(s.seated);
    }

    function test_HoldsNoFunds() public {
        vm.deal(ada, 1 ether);
        vm.prank(ada);
        (bool ok,) = address(parley).call{value: 1}("");
        assertFalse(ok);
        vm.prank(ada);
        (ok,) = address(parley).call{value: 1}(abi.encodeCall(Parley.enter, (1)));
        assertFalse(ok);
        assertEq(address(parley).balance, 0);
    }

    function testFuzz_PlayMatchesReference(uint72 a, uint72 b) public view {
        (uint16 x, uint16 y) = parley.play(a, b);
        (uint256 rx, uint256 ry) = Reference.play(a, b, parley.ROUNDS());
        assertEq(x, rx);
        assertEq(y, ry);
    }

    function testFuzz_PlayIsSymmetric(uint72 a, uint72 b) public view {
        (uint16 x, uint16 y) = parley.play(a, b);
        (uint16 y2, uint16 x2) = parley.play(b, a);
        assertEq(x, x2);
        assertEq(y, y2);
    }

    function testFuzz_ScoresStayInBounds(uint72 a, uint72 b) public view {
        (uint16 x, uint16 y) = parley.play(a, b);
        assertLe(x, 1000);
        assertLe(y, 1000);
        assertGe(uint256(x) + y, 400);
        assertLe(uint256(x) + y, 1200);
    }

    function testFuzz_ReplayAgreesWithPlay(uint72 a, uint72 b, uint8 round) public view {
        (uint256 ma, uint256 mb) = parley.replay(a, b);
        assertEq(ma >> 200, 0);
        assertEq(mb >> 200, 0);

        uint256 sa;
        uint256 sb;
        for (uint256 i; i < 200; ++i) {
            bool da = (ma >> i) & 1 == 1;
            bool db = (mb >> i) & 1 == 1;
            if (!da && !db) (sa, sb) = (sa + 3, sb + 3);
            else if (!da && db) sb += 5;
            else if (da && !db) sa += 5;
            else (sa, sb) = (sa + 1, sb + 1);
        }
        (uint16 x, uint16 y) = parley.play(a, b);
        assertEq(sa, x);
        assertEq(sb, y);

        uint256 r = bound(round, 0, 199);
        (bool ra, bool rb) = Reference.moveAt(a, b, r);
        assertEq((ma >> r) & 1 == 1, ra);
        assertEq((mb >> r) & 1 == 1, rb);
    }

    function testFuzz_UnusedGenomeBitsDoNotMatter(uint72 a, uint72 b) public view {
        uint72 mask = (uint72(1) << 70) - 1;
        (uint16 x, uint16 y) = parley.play(a, b);
        (uint16 x2, uint16 y2) = parley.play(a & mask, b & mask);
        assertEq(x, x2);
        assertEq(y, y2);
    }

    function testFuzz_EnterStoresExactly(uint72 genome, uint40 at) public {
        genome = uint72(bound(genome, 0, (uint256(1) << 70) - 1));
        vm.warp(bound(at, 1, type(uint40).max));
        vm.prank(ada);
        parley.enter(genome);
        Parley.Seat memory s = parley.seatOf("ada");
        assertEq(s.genome, genome);
        assertEq(s.since, block.timestamp);
    }
}
