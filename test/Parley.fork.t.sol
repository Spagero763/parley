// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Parley, IAgentId} from "../src/Parley.sol";

interface ILiveRegistry {
    function balanceOf(address) external view returns (uint256);
    function ownerOf(uint256) external view returns (address);
    function ownerOfHandle(string calldata) external view returns (address);
    function handleOf(address) external view returns (string memory);
    function transferFrom(address, address, uint256) external;
}

/// Runs against the live Agent ID registry. Set BSC_RPC_URL to enable.
contract ParleyForkTest is Test {
    ILiveRegistry constant REGISTRY = ILiveRegistry(0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F);
    uint256 constant HOUSE = 8;

    Parley parley;
    bool live;

    function setUp() public {
        string memory url = vm.envOr("BSC_RPC_URL", string(""));
        if (bytes(url).length == 0) return;
        vm.createSelectFork(url);
        parley = new Parley(IAgentId(address(REGISTRY)));
        live = true;
    }

    modifier onFork() {
        if (!live) {
            vm.skip(true);
            return;
        }
        _;
    }

    function _holder(string memory name) internal view returns (address holder) {
        holder = REGISTRY.ownerOfHandle(name);
        assertTrue(holder != address(0), "name no longer registered");
    }

    function test_Fork_RealHolderTakesASeatUnderItsName() public onFork {
        address holder = _holder("heyi");
        vm.prank(holder);
        uint32 seat = parley.enter(123);

        assertEq(seat, HOUSE);
        bytes32 key = parley.keys(HOUSE);
        assertEq(parley.nameOf(key), "heyi");
        assertEq(REGISTRY.ownerOf(uint256(key)), holder);
        assertEq(parley.seatOf("heyi").genome, 123);
    }

    function test_Fork_TwoRealHoldersDuelByName() public onFork {
        address a = _holder("heyi");
        address b = _holder("binance");
        vm.prank(a);
        parley.enter(type(uint64).max);
        vm.prank(b);
        parley.enter(0);

        vm.prank(a);
        (uint16 mine, uint16 theirs) = parley.duel("binance");
        assertEq(mine, 1000);
        assertEq(theirs, 0);
    }

    function test_Fork_NonHolderIsRefused() public onFork {
        address nobody = makeAddr("nobody");
        assertEq(REGISTRY.balanceOf(nobody), 0);
        vm.prank(nobody);
        vm.expectRevert(Parley.NoAgentId.selector);
        parley.enter(1);
    }

    function test_Fork_NameCannotBeMovedToASecondWallet() public onFork {
        address holder = _holder("heyi");
        uint256 id = uint256(keccak256("heyi"));
        vm.prank(holder);
        vm.expectRevert();
        REGISTRY.transferFrom(holder, makeAddr("second"), id);
    }

    function test_Fork_NamesResolveOnlyInLowercase() public onFork {
        assertEq(REGISTRY.ownerOfHandle("HEYI"), address(0));
        address holder = _holder("heyi");
        vm.prank(holder);
        parley.enter(5);
        assertFalse(parley.seatOf("HEYI").seated);
        assertTrue(parley.seatOf("heyi").seated);
    }

    function test_Fork_EnterGasStaysSmall() public onFork {
        address holder = _holder("heyi");
        vm.prank(holder);
        uint256 before = gasleft();
        parley.enter(5);
        uint256 used = before - gasleft();
        assertLt(used, 200_000);
    }
}
