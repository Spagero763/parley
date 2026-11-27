// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {Parley, IAgentId} from "../src/Parley.sol";

contract Deploy is Script {
    address constant REGISTRY = 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F;

    function run() external returns (Parley parley) {
        require(block.chainid == 56, "BNB Chain mainnet only");
        vm.startBroadcast();
        parley = new Parley(IAgentId(REGISTRY));
        vm.stopBroadcast();
        require(parley.seats() == 8, "house seats missing");
    }
}
