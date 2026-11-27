export const parleyAbi = [
  {
    "type": "constructor",
    "inputs": [
      {
        "name": "registry_",
        "type": "address",
        "internalType": "contract IAgentId"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "ROUNDS",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "duel",
    "inputs": [
      {
        "name": "rival",
        "type": "string",
        "internalType": "string"
      }
    ],
    "outputs": [
      {
        "name": "mine",
        "type": "uint16",
        "internalType": "uint16"
      },
      {
        "name": "theirs",
        "type": "uint16",
        "internalType": "uint16"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "duelCount",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "duels",
    "inputs": [
      {
        "name": "from",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "count",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "out",
        "type": "tuple[]",
        "internalType": "struct Parley.Duel[]",
        "components": [
          {
            "name": "challenger",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "rival",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "challengerScore",
            "type": "uint16",
            "internalType": "uint16"
          },
          {
            "name": "rivalScore",
            "type": "uint16",
            "internalType": "uint16"
          },
          {
            "name": "at",
            "type": "uint40",
            "internalType": "uint40"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "enter",
    "inputs": [
      {
        "name": "genome",
        "type": "uint72",
        "internalType": "uint72"
      }
    ],
    "outputs": [
      {
        "name": "seat",
        "type": "uint32",
        "internalType": "uint32"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "keys",
    "inputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "moveCount",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "moves",
    "inputs": [
      {
        "name": "from",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "count",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "out",
        "type": "tuple[]",
        "internalType": "struct Parley.Move[]",
        "components": [
          {
            "name": "genome",
            "type": "uint72",
            "internalType": "uint72"
          },
          {
            "name": "at",
            "type": "uint40",
            "internalType": "uint40"
          },
          {
            "name": "seat",
            "type": "uint32",
            "internalType": "uint32"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "nameOf",
    "inputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "string",
        "internalType": "string"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "play",
    "inputs": [
      {
        "name": "a",
        "type": "uint72",
        "internalType": "uint72"
      },
      {
        "name": "b",
        "type": "uint72",
        "internalType": "uint72"
      }
    ],
    "outputs": [
      {
        "name": "scoreA",
        "type": "uint16",
        "internalType": "uint16"
      },
      {
        "name": "scoreB",
        "type": "uint16",
        "internalType": "uint16"
      }
    ],
    "stateMutability": "pure"
  },
  {
    "type": "function",
    "name": "registry",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "contract IAgentId"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "replay",
    "inputs": [
      {
        "name": "a",
        "type": "uint72",
        "internalType": "uint72"
      },
      {
        "name": "b",
        "type": "uint72",
        "internalType": "uint72"
      }
    ],
    "outputs": [
      {
        "name": "movesA",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "movesB",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "pure"
  },
  {
    "type": "function",
    "name": "seatOf",
    "inputs": [
      {
        "name": "name",
        "type": "string",
        "internalType": "string"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "tuple",
        "internalType": "struct Parley.Seat",
        "components": [
          {
            "name": "genome",
            "type": "uint72",
            "internalType": "uint72"
          },
          {
            "name": "since",
            "type": "uint40",
            "internalType": "uint40"
          },
          {
            "name": "index",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "changes",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "house",
            "type": "bool",
            "internalType": "bool"
          },
          {
            "name": "seated",
            "type": "bool",
            "internalType": "bool"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "seatOfHolder",
    "inputs": [
      {
        "name": "holder",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "name",
        "type": "string",
        "internalType": "string"
      },
      {
        "name": "seat",
        "type": "tuple",
        "internalType": "struct Parley.Seat",
        "components": [
          {
            "name": "genome",
            "type": "uint72",
            "internalType": "uint72"
          },
          {
            "name": "since",
            "type": "uint40",
            "internalType": "uint40"
          },
          {
            "name": "index",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "changes",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "house",
            "type": "bool",
            "internalType": "bool"
          },
          {
            "name": "seated",
            "type": "bool",
            "internalType": "bool"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "seats",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "table",
    "inputs": [
      {
        "name": "from",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "count",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "names",
        "type": "string[]",
        "internalType": "string[]"
      },
      {
        "name": "genomes",
        "type": "uint72[]",
        "internalType": "uint72[]"
      },
      {
        "name": "since",
        "type": "uint40[]",
        "internalType": "uint40[]"
      },
      {
        "name": "house",
        "type": "bool[]",
        "internalType": "bool[]"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "tally",
    "inputs": [
      {
        "name": "name",
        "type": "string",
        "internalType": "string"
      },
      {
        "name": "from",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "count",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "points",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "matches",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "event",
    "name": "Dueled",
    "inputs": [
      {
        "name": "challenger",
        "type": "bytes32",
        "indexed": true,
        "internalType": "bytes32"
      },
      {
        "name": "rival",
        "type": "bytes32",
        "indexed": true,
        "internalType": "bytes32"
      },
      {
        "name": "challengerScore",
        "type": "uint16",
        "indexed": false,
        "internalType": "uint16"
      },
      {
        "name": "rivalScore",
        "type": "uint16",
        "indexed": false,
        "internalType": "uint16"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "Entered",
    "inputs": [
      {
        "name": "key",
        "type": "bytes32",
        "indexed": true,
        "internalType": "bytes32"
      },
      {
        "name": "name",
        "type": "string",
        "indexed": false,
        "internalType": "string"
      },
      {
        "name": "genome",
        "type": "uint72",
        "indexed": false,
        "internalType": "uint72"
      },
      {
        "name": "seat",
        "type": "uint32",
        "indexed": false,
        "internalType": "uint32"
      }
    ],
    "anonymous": false
  },
  {
    "type": "error",
    "name": "BadGenome",
    "inputs": []
  },
  {
    "type": "error",
    "name": "HouseSeat",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NoAgentId",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NotSeated",
    "inputs": []
  },
  {
    "type": "error",
    "name": "SelfDuel",
    "inputs": []
  },
  {
    "type": "error",
    "name": "Unchanged",
    "inputs": []
  }
] as const;
