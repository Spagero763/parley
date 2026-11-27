// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IAgentId {
    function handleOf(address owner) external view returns (string memory);
}

/// @notice Iterated prisoner's dilemma with one seat per Agent ID name.
/// A strategy is a 70-bit genome. Bits 0..63 are a lookup table over the last
/// three rounds: each round is two bits (own move, then the other side's move,
/// 1 = defect), newest round in the low bits. Bits 64..69 are the three rounds
/// the strategy assumes happened before the first move.
contract Parley {
    uint256 public constant ROUNDS = 200;
    uint256 internal constant GENOME_BITS = 70;

    struct Seat {
        uint72 genome;
        uint40 since;
        uint32 index;
        uint32 changes;
        bool house;
        bool seated;
    }

    struct Move {
        uint72 genome;
        uint40 at;
        uint32 seat;
    }

    struct Duel {
        uint32 challenger;
        uint32 rival;
        uint16 challengerScore;
        uint16 rivalScore;
        uint40 at;
    }

    IAgentId public immutable registry;

    mapping(bytes32 => Seat) internal _seats;
    mapping(bytes32 => string) public nameOf;
    bytes32[] public keys;
    Move[] internal _moves;
    Duel[] internal _duels;

    event Entered(bytes32 indexed key, string name, uint72 genome, uint32 seat);
    event Dueled(bytes32 indexed challenger, bytes32 indexed rival, uint16 challengerScore, uint16 rivalScore);

    error NoAgentId();
    error BadGenome();
    error Unchanged();
    error NotSeated();
    error SelfDuel();
    error HouseSeat();

    constructor(IAgentId registry_) {
        registry = registry_;
        _house("house/always-cooperate", 0);
        _house("house/always-defect", type(uint64).max);
        _house("house/tit-for-tat", _table(0));
        _house("house/suspicious-tit-for-tat", _table(0) | (uint72(1) << 64));
        _house("house/tit-for-two-tats", _table(1));
        _house("house/two-tits-for-tat", _table(2));
        _house("house/grim", _table(3));
        _house("house/pavlov", _table(4));
    }

    /// @notice Take or update the caller's seat. The seat belongs to the name, not the address.
    function enter(uint72 genome) external returns (uint32 seat) {
        if (genome >> GENOME_BITS != 0) revert BadGenome();
        string memory name = registry.handleOf(msg.sender);
        if (bytes(name).length == 0) revert NoAgentId();

        bytes32 key = keccak256(bytes(name));
        Seat storage s = _seats[key];
        if (s.house) revert HouseSeat();
        if (!s.seated) {
            s.seated = true;
            s.index = uint32(keys.length);
            keys.push(key);
            nameOf[key] = name;
        } else if (s.genome == genome) {
            revert Unchanged();
        }
        s.genome = genome;
        s.since = uint40(block.timestamp);
        s.changes += 1;
        seat = s.index;

        _moves.push(Move(genome, uint40(block.timestamp), seat));
        emit Entered(key, name, genome, seat);
    }

    /// @notice Play the caller's seat against a rival addressed by name and record the result.
    function duel(string calldata rival) external returns (uint16 mine, uint16 theirs) {
        string memory name = registry.handleOf(msg.sender);
        if (bytes(name).length == 0) revert NoAgentId();

        bytes32 me = keccak256(bytes(name));
        bytes32 them = keccak256(bytes(rival));
        if (me == them) revert SelfDuel();
        Seat storage a = _seats[me];
        Seat storage b = _seats[them];
        if (!a.seated || !b.seated) revert NotSeated();

        (mine, theirs) = play(a.genome, b.genome);
        _duels.push(Duel(a.index, b.index, mine, theirs, uint40(block.timestamp)));
        emit Dueled(me, them, mine, theirs);
    }

    function play(uint72 a, uint72 b) public pure returns (uint16 scoreA, uint16 scoreB) {
        uint256 ha = (a >> 64) & 63;
        uint256 hb = (b >> 64) & 63;
        uint256 sa;
        uint256 sb;
        for (uint256 i; i < ROUNDS; ++i) {
            uint256 ma = (a >> ha) & 1;
            uint256 mb = (b >> hb) & 1;
            if (ma == 0) {
                if (mb == 0) {
                    sa += 3;
                    sb += 3;
                } else {
                    sb += 5;
                }
            } else if (mb == 0) {
                sa += 5;
            } else {
                sa += 1;
                sb += 1;
            }
            ha = ((ha << 2) | (ma << 1) | mb) & 63;
            hb = ((hb << 2) | (mb << 1) | ma) & 63;
        }
        return (uint16(sa), uint16(sb));
    }

    /// @notice Every move of a match. Bit i of each word is that side's move in round i.
    function replay(uint72 a, uint72 b) external pure returns (uint256 movesA, uint256 movesB) {
        uint256 ha = (a >> 64) & 63;
        uint256 hb = (b >> 64) & 63;
        for (uint256 i; i < ROUNDS; ++i) {
            uint256 ma = (a >> ha) & 1;
            uint256 mb = (b >> hb) & 1;
            movesA |= ma << i;
            movesB |= mb << i;
            ha = ((ha << 2) | (ma << 1) | mb) & 63;
            hb = ((hb << 2) | (mb << 1) | ma) & 63;
        }
    }

    function seats() external view returns (uint256) {
        return keys.length;
    }

    function seatOf(string calldata name) external view returns (Seat memory) {
        return _seats[keccak256(bytes(name))];
    }

    function seatOfHolder(address holder) external view returns (string memory name, Seat memory seat) {
        name = registry.handleOf(holder);
        seat = _seats[keccak256(bytes(name))];
    }

    function table(uint256 from, uint256 count)
        external
        view
        returns (string[] memory names, uint72[] memory genomes, uint40[] memory since, bool[] memory house)
    {
        uint256 end = _end(from, count, keys.length);
        uint256 n = end > from ? end - from : 0;
        names = new string[](n);
        genomes = new uint72[](n);
        since = new uint40[](n);
        house = new bool[](n);
        for (uint256 i; i < n; ++i) {
            bytes32 key = keys[from + i];
            Seat storage s = _seats[key];
            names[i] = nameOf[key];
            genomes[i] = s.genome;
            since[i] = s.since;
            house[i] = s.house;
        }
    }

    /// @notice Points a seat scores against seats [from, from + count), itself excluded.
    function tally(string calldata name, uint256 from, uint256 count)
        external
        view
        returns (uint256 points, uint256 matches)
    {
        bytes32 key = keccak256(bytes(name));
        Seat storage s = _seats[key];
        if (!s.seated) revert NotSeated();
        uint256 end = _end(from, count, keys.length);
        for (uint256 i = from; i < end; ++i) {
            if (i == s.index) continue;
            (uint16 mine,) = play(s.genome, _seats[keys[i]].genome);
            points += mine;
            ++matches;
        }
    }

    function moveCount() external view returns (uint256) {
        return _moves.length;
    }

    function duelCount() external view returns (uint256) {
        return _duels.length;
    }

    function moves(uint256 from, uint256 count) external view returns (Move[] memory out) {
        uint256 end = _end(from, count, _moves.length);
        out = new Move[](end > from ? end - from : 0);
        for (uint256 i; i < out.length; ++i) {
            out[i] = _moves[from + i];
        }
    }

    function duels(uint256 from, uint256 count) external view returns (Duel[] memory out) {
        uint256 end = _end(from, count, _duels.length);
        out = new Duel[](end > from ? end - from : 0);
        for (uint256 i; i < out.length; ++i) {
            out[i] = _duels[from + i];
        }
    }

    function _end(uint256 from, uint256 count, uint256 length) internal pure returns (uint256) {
        if (from >= length) return from;
        uint256 room = length - from;
        return from + (count < room ? count : room);
    }

    function _house(string memory name, uint72 genome) internal {
        bytes32 key = keccak256(bytes(name));
        uint32 index = uint32(keys.length);
        _seats[key] = Seat(genome, uint40(block.timestamp), index, 1, true, true);
        nameOf[key] = name;
        keys.push(key);
        _moves.push(Move(genome, uint40(block.timestamp), index));
        emit Entered(key, name, genome, index);
    }

    /// 0 tit for tat, 1 tit for two tats, 2 two tits for tat, 3 grim, 4 pavlov
    function _table(uint256 rule) internal pure returns (uint72 genome) {
        for (uint256 h; h < 64; ++h) {
            uint256 theirs = h & 1;
            uint256 mine = (h >> 1) & 1;
            uint256 theirsBefore = (h >> 2) & 1;
            uint256 d;
            if (rule == 0) d = theirs;
            else if (rule == 1) d = theirs & theirsBefore;
            else if (rule == 2) d = theirs | theirsBefore;
            else if (rule == 3) d = theirs | mine;
            else d = theirs ^ mine;
            genome |= uint72(d << h);
        }
    }
}
