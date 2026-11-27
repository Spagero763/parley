// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// Slow, literal version of the game used to check the contract's bit arithmetic.
library Reference {
    struct Round {
        bool mine;
        bool theirs;
    }

    function play(uint72 a, uint72 b, uint256 rounds) internal pure returns (uint256 scoreA, uint256 scoreB) {
        Round[3] memory pastA = _premise(a);
        Round[3] memory pastB = _premise(b);
        for (uint256 i; i < rounds; ++i) {
            bool da = _defects(a, pastA);
            bool db = _defects(b, pastB);
            if (!da && !db) {
                scoreA += 3;
                scoreB += 3;
            } else if (!da && db) {
                scoreB += 5;
            } else if (da && !db) {
                scoreA += 5;
            } else {
                scoreA += 1;
                scoreB += 1;
            }
            pastA = _push(pastA, da, db);
            pastB = _push(pastB, db, da);
        }
    }

    function moveAt(uint72 a, uint72 b, uint256 round) internal pure returns (bool da, bool db) {
        Round[3] memory pastA = _premise(a);
        Round[3] memory pastB = _premise(b);
        for (uint256 i; i <= round; ++i) {
            da = _defects(a, pastA);
            db = _defects(b, pastB);
            pastA = _push(pastA, da, db);
            pastB = _push(pastB, db, da);
        }
    }

    // past[0] is the newest round
    function _premise(uint72 g) private pure returns (Round[3] memory past) {
        uint256 p = (g >> 64) & 63;
        for (uint256 k; k < 3; ++k) {
            past[k] = Round(((p >> (2 * k + 1)) & 1) == 1, ((p >> (2 * k)) & 1) == 1);
        }
    }

    function _defects(uint72 g, Round[3] memory past) private pure returns (bool) {
        uint256 index;
        for (uint256 k; k < 3; ++k) {
            if (past[k].mine) index += 2 ** (2 * k + 1);
            if (past[k].theirs) index += 2 ** (2 * k);
        }
        return ((g / (2 ** index)) % 2) == 1;
    }

    function _push(Round[3] memory past, bool mine, bool theirs) private pure returns (Round[3] memory next) {
        next[0] = Round(mine, theirs);
        next[1] = past[0];
        next[2] = past[1];
    }
}
