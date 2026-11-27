// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Parley, IAgentId} from "../src/Parley.sol";
import {MockAgentId} from "./utils/MockAgentId.sol";

/// Matches computed by the JavaScript engine, replayed through the contract.
/// Regenerate with `node skills/parley/scripts/vectors.mjs`.
contract VectorsTest is Test {
    function test_ContractAgreesWithTheOffchainEngine() public {
        Parley parley = new Parley(IAgentId(address(new MockAgentId())));
        string memory json = vm.readFile("test/vectors.json");
        uint256[] memory a = vm.parseJsonUintArray(json, ".a");
        uint256[] memory b = vm.parseJsonUintArray(json, ".b");
        uint256[] memory scoreA = vm.parseJsonUintArray(json, ".scoreA");
        uint256[] memory scoreB = vm.parseJsonUintArray(json, ".scoreB");
        uint256[] memory movesA = vm.parseJsonUintArray(json, ".movesA");
        uint256[] memory movesB = vm.parseJsonUintArray(json, ".movesB");

        assertGe(a.length, 400);
        for (uint256 i; i < a.length; ++i) {
            (uint16 x, uint16 y) = parley.play(uint72(a[i]), uint72(b[i]));
            assertEq(x, scoreA[i]);
            assertEq(y, scoreB[i]);
            (uint256 ma, uint256 mb) = parley.replay(uint72(a[i]), uint72(b[i]));
            assertEq(ma, movesA[i]);
            assertEq(mb, movesB[i]);
        }
    }

    function test_HouseGenomesMatchTheEngine() public {
        Parley parley = new Parley(IAgentId(address(new MockAgentId())));
        string memory json = vm.readFile("test/vectors.json");
        uint256[] memory a = vm.parseJsonUintArray(json, ".a");
        (, uint72[] memory genomes,,) = parley.table(0, 8);
        // the first 64 vectors are the 8 house strategies against each other, row by row
        for (uint256 i; i < 8; ++i) {
            assertEq(genomes[i], a[i * 8]);
        }
    }
}
