{
  "rules": {
    "referrals": {
      "$uid": {
        ".read": "auth != null && (auth.uid === $uid || (auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true))",
        ".write": "auth != null && auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true",
        "code": {
          ".write": "auth != null && auth.uid === $uid && newData.isString() && newData.val().length <= 32"
        },
        "ntRead": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "ntDeleted": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "coupleState": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "coupleOutProposal": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "coupleOwnedRings": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "coupleHandledTs": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "coupleDivorcedAt": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "coupleArchivedHearts": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "friendsList": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "friendOutRequests": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "friendHandledTs": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "evId": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "evCust": {
          ".write": "auth != null && auth.uid === $uid && (!newData.exists() || (newData.isNumber() && newData.val() >= 0 && newData.val() <= 100000))"
        },
        "evDays": {
          ".write": "auth != null && auth.uid === $uid"
        },
        "evWish": {
          ".write": "auth != null && auth.uid === $uid && (!newData.exists() || (newData.isString() && newData.val().length <= 120))"
        },
        "updatedAt": {
          ".write": "auth != null && auth.uid === $uid && newData.isNumber()"
        },
        "cloudSave": {
          ".write": "auth != null && auth.uid === $uid && !newData.exists()"
        }
      }
    },
    "refCodes": {
      ".read": true,
      ".indexOn": [".key", ".value"],
      "$code": {
        ".write": "(auth != null && auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true && $code.beginsWith('CH_DEL_')) || (auth != null && ((!newData.exists() && (data.val() === auth.uid || $code.beginsWith('NT_U_' + auth.uid + '_') || $code.beginsWith('CP_ASK_' + auth.uid + '_') || $code.beginsWith('CP_ANS_' + auth.uid + '_') || $code.beginsWith('CP_HRT_' + auth.uid + '_') || $code.beginsWith('FR_ASK_' + auth.uid + '_') || $code.beginsWith('FR_ANS_' + auth.uid + '_'))) || ($code.beginsWith('SEC_REP_') && !data.exists() && newData.isString() && newData.val().length <= 128) || (newData.isString() && newData.val() === auth.uid && (!data.exists() || data.val() === auth.uid) && !$code.beginsWith('NT_') && !$code.beginsWith('GC_') && !$code.beginsWith('LOT_') && !$code.beginsWith('SEC_') && !$code.beginsWith('SRV_MAINT_') && !$code.beginsWith('DRAW_EVT_') && !$code.beginsWith('RACE_EVT_') && !$code.beginsWith('CH_DEL_'))))"
      }
    },
    "lottery": {
      ".read": true,
      ".write": false
    },
    "serverEvent": {
      ".read": true,
      "arcade_caro": {
        "lobby": {
          "$roomId": {
            ".write": "auth != null",
            ".validate": "!newData.exists() || (newData.child('j').isString() && newData.child('j').val().length <= 16384 && newData.child('ts').isNumber())"
          }
        },
        "state": {
          "$roomId": {
            ".write": "auth != null",
            ".validate": "!newData.exists() || (newData.child('j').isString() && newData.child('j').val().length <= 131072 && newData.child('ts').isNumber())"
          }
        },
        "inbox": {
          "$roomId": {
            ".write": "auth != null && !newData.exists()",
            "$msgId": {
              ".write": "auth != null",
              ".validate": "!newData.exists() || (newData.child('j').isString() && newData.child('j').val().length <= 32768 && newData.child('ts').isNumber())"
            }
          }
        },
        "board": {
          ".indexOn": ["elo", "cupPts"],
          "$uid": {
            ".write": "auth != null && ($uid === auth.uid || (auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true))",
            ".validate": "(auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || (newData.child('elo').isNumber() && newData.child('elo').val() >= 0 && newData.child('elo').val() <= 4000 && (!data.exists() ? newData.child('elo').val() <= 1300 : newData.child('elo').val() <= data.child('elo').val() + 120) && (!newData.child('cupPts').exists() || (newData.child('cupPts').isNumber() && newData.child('cupPts').val() >= 0 && newData.child('cupPts').val() <= 100000)) && (!newData.child('games').exists() || (newData.child('games').isNumber() && newData.child('games').val() >= 0 && newData.child('games').val() <= 10000)))"
          }
        }
      },
      "arcade_masoi": {
        "lobby": {
          "$roomId": {
            ".write": "auth != null",
            ".validate": "!newData.exists() || (newData.child('j').isString() && newData.child('j').val().length <= 16384 && newData.child('ts').isNumber())"
          }
        },
        "state": {
          "$roomId": {
            ".write": "auth != null",
            ".validate": "!newData.exists() || (newData.child('j').isString() && newData.child('j').val().length <= 131072 && newData.child('ts').isNumber())"
          }
        },
        "inbox": {
          "$roomId": {
            ".write": "auth != null && !newData.exists()",
            "$msgId": {
              ".write": "auth != null",
              ".validate": "!newData.exists() || (newData.child('j').isString() && newData.child('j').val().length <= 32768 && newData.child('ts').isNumber())"
            }
          }
        },
        "board": {
          ".indexOn": ["mr"],
          "$uid": {
            ".write": "auth != null && ($uid === auth.uid || (auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true))",
            ".validate": "(auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || (newData.child('mr').isNumber() && newData.child('mr').val() >= 0 && newData.child('mr').val() <= 4000 && (!data.exists() ? newData.child('mr').val() <= 1300 : newData.child('mr').val() <= data.child('mr').val() + 120) && (!newData.child('games').exists() || (newData.child('games').isNumber() && newData.child('games').val() >= 0 && newData.child('games').val() <= 10000)))"
          }
        },
        "seasonRewards": {
          ".write": false
        },
        "settledSeasons": {
          ".write": false
        }
      },
      "temple": {
        ".write": false,
        "board": {
          "week": {
            "$weekKey": {
              ".indexOn": ["score"]
            }
          },
          "total": {
            ".indexOn": ["score"]
          }
        }
      },
      "race_streaks": {
        "$uid": {
          ".write": "auth != null && auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true"
        }
      },
      "race_hall": {
        "$day": {
          ".write": "auth != null && ((auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || (newData.exists() && (!data.exists() || (data.child('updatedAt').isNumber() && now - data.child('updatedAt').val() <= 60000))))",
          ".validate": "(auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || !newData.exists() || (newData.child('day').isString() && newData.child('top').exists() && newData.child('updatedAt').isNumber())"
        }
      },
      "$otherEvent": {
        ".write": "auth != null && auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true",
        "meta": {
          ".write": "auth != null && auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true"
        },
        "players": {
          "$uid": {
            ".write": "auth != null && $otherEvent !== 'temple' && $otherEvent !== 'arcade_caro' && $otherEvent !== 'arcade_masoi' && !$otherEvent.beginsWith('race_') && ($uid === auth.uid || (auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true))",
            "n": {
              ".write": "auth != null && $otherEvent.beginsWith('race_') && $uid === auth.uid && newData.isString() && newData.val().length <= 40"
            },
            "u": {
              ".write": "auth != null && $otherEvent.beginsWith('race_') && $uid === auth.uid && newData.isNumber()"
            }
          }
        },
        "shops": {
          "$uid": {
            ".write": "auth != null && $otherEvent !== 'temple' && $otherEvent !== 'arcade_caro' && $otherEvent !== 'arcade_masoi' && ($uid === auth.uid || (auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true))",
            ".validate": "(auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || !newData.exists() || (newData.child('c').isNumber() && newData.child('c').val() >= 0 && newData.child('c').val() <= 100000 && newData.child('s').isString() && newData.child('s').val().length <= 60)"
          }
        },
        "chat": {
          "$msgId": {
            ".write": "auth != null && $otherEvent !== 'temple' && $otherEvent !== 'arcade_caro' && $otherEvent !== 'arcade_masoi' && ((auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || (!data.exists() && newData.exists()))",
            ".validate": "(auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || !newData.exists() || (newData.child('x').isString() && newData.child('x').val().length <= 240 && newData.child('n').isString() && newData.child('n').val().length <= 40 && newData.child('ts').isNumber())"
          }
        },
        "summary": {
          ".write": "auth != null && $otherEvent !== 'temple' && $otherEvent !== 'arcade_caro' && $otherEvent !== 'arcade_masoi' && ((auth.uid === 'vyw6xUTeY0f4aClrahfnx2dKl8U2' && auth.token.email === 'nguyentrang160888386@gmail.com' && auth.token.email_verified === true) || newData.exists())"
        }
      }
    },
    "serverChat": {
      ".read": false,
      ".write": false
    },
    "guild": {
      ".read": false,
      ".write": false
    }
  }
}