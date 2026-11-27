// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

contract MockAgentId {
    mapping(address => string) public handleOf;

    function set(address owner, string calldata name) external {
        handleOf[owner] = name;
    }
}
