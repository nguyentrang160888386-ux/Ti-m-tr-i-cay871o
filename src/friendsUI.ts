// Giao diện Kết Bạn Qua Mã Kết Bạn (100% Realtime Database, chỉ kết nối đúng nhánh khi mở giao diện)
import type { FriendItem, FriendRequestInfo } from './firebaseCloud';
import type { CoupleUIRuntime } from './coupleUI';

type FriendTabId = 'list' | 'requests' | 'add';

function trF(rt: CoupleUIRuntime, vi: string, en: string, id?: string): string {
  const lang = rt.wa?.() || 'vi';
  if (lang === 'id' && id) return id;
  return rt.fp ? rt.fp(vi, en) : lang === 'en' ? en : vi;
}

export function renderFriendsModal(
  _props: { open?: boolean; onClose?: () => void },
  _rt: CoupleUIRuntime,
) {
  // Chức năng bạn bè đang được ẩn và vô hiệu hóa
  return null;
  const rt = _rt;
  const props = _props;
  const { U, C, useState, useEffect, useCloudState, CloudAccountSection, EB, cB, H, G, P, R } = rt;
  const t = useCloudState();

  const [tab, setTab] = useState<FriendTabId>('list');
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmUnfriendUid, setConfirmUnfriendUid] = useState<string>('');

  const user = t?.user;
  const busy = !!t?.friendBusy || !!t?.syncing;
  const shop = t?.getShopSnapshot?.() || {
    hasShop: false,
    shopName: R('Tiệm Trái Cây'),
    level: 1,
    money: 0,
    day: 1,
    owner: 'anh',
  };
  const myCode: string = t?.friendCode || '';
  const friends: FriendItem[] = t?.friendsList || [];
  const inReqs: FriendRequestInfo[] = t?.friendIncomingRequests || [];
  const outReqs: FriendRequestInfo[] = t?.friendOutgoingRequests || [];
  const maxLimit: number = t?.friendMaxLimit || 50;

  useEffect(() => {
    if (!props.open) return;
    t?.setRealtimeViewOpen?.('friends', true);
    t?.refreshFriendState?.();
    return () => {
      t?.setRealtimeViewOpen?.('friends', false);
    };
  }, [props.open]);

  if (!props.open) return null;

  const copyCode = () => {
    if (!myCode) return;
    H.play('tap');
    const u = typeof window !== 'undefined' ? window.location.href.split('?')[0].split('#')[0] : '';
    const shareText = trF(
      rt,
      `Vào game Tiệm Bán Trái Cây kết bạn giao lưu chủ tiệm với mình nha! 🤝🍉\nMã kết bạn của mình: ${myCode}\n👉 Vào mở tiệm ngay tại: ${u}`,
      `Play The Saigon Fruit Shop and add me as a friend! 🤝🍉\nMy Friend Code: ${myCode}\n👉 Play now at: ${u}`,
      `Ayo main Toko Buah Saigon dan berteman denganku! 🤝🍉\nKode Temanku: ${myCode}\n👉 Main di: ${u}`,
    );
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(shareText);
      } else {
        throw 0;
      }
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = shareText;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {}
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    G(
      trF(
        rt,
        'Đã sao chép lời mời & Mã Kết Bạn!',
        'Copied invitation & Friend Code!',
        'Undangan & Kode Teman berhasil disalin!',
      ),
      'good',
      2400,
    );
  };

  const copyCodeOnly = () => {
    if (!myCode) return;
    H.play('tap');
    try {
      navigator.clipboard?.writeText?.(myCode);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    G(
      trF(rt, `Đã sao chép mã: ${myCode}`, `Copied code: ${myCode}`, `Kode disalin: ${myCode}`),
      'good',
      2000,
    );
  };

  const onSendRequest = async () => {
    if (busy || !codeInput.trim()) return;
    H.play('tap');
    const ok = await t?.sendFriendRequestByCode?.(codeInput);
    if (ok) {
      setCodeInput('');
    }
  };

  const onAccept = async (req: FriendRequestInfo) => {
    if (busy) return;
    H.play('tap');
    await t?.acceptFriendRequest?.(req);
  };

  const onDecline = async (req: FriendRequestInfo) => {
    if (busy) return;
    H.play('tap');
    await t?.declineFriendRequest?.(req);
  };

  const onCancelOut = async (req: FriendRequestInfo) => {
    if (busy) return;
    H.play('tap');
    await t?.cancelOutgoingFriendRequest?.(req);
  };

  const onUnfriend = async (friend: FriendItem) => {
    if (busy) return;
    H.play('tap');
    const ok = await t?.removeFriend?.(friend.uid);
    if (ok) {
      setConfirmUnfriendUid('');
    }
  };

  const fmtDate = (ms?: number) => {
    if (!ms) return '---';
    try {
      const d = new Date(ms);
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    } catch {
      return '---';
    }
  };

  const renderMyCodeCard = () =>
    U('div', {
      class: 'cp-card cp-mycode-card',
      style: {
        background: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)',
        borderColor: '#0369a1',
      },
      children: [
        U('div', {
          class: 'cp-card-head',
          children: [
            U('span', {
              class: 'cp-card-title',
              children: [
                U('span', { style: { fontSize: '16px' }, children: '🪪' }),
                U('span', {
                  children: trF(rt, 'Mã Kết Bạn Của Tiệm Bạn', 'Your Shop Friend Code', 'Kode Teman Tokomu'),
                }),
              ],
            }),
            U('span', {
              class: 'cp-status-pill ok',
              children: `${friends.length}/${maxLimit} ${trF(rt, 'Bạn bè', 'Friends', 'Teman')}`,
            }),
          ],
        }),
        U('div', {
          class: 'cp-code-ticket',
          style: { borderColor: '#0284c7', background: '#fff' },
          children: [
            U('div', {
              class: 'cp-code-display',
              onClick: copyCodeOnly,
              title: trF(rt, 'Chạm để sao chép mã', 'Tap to copy code', 'Ketuk untuk menyalin'),
              children: [
                U('small', {
                  style: { color: '#0369a1' },
                  children: trF(rt, 'MÃ KẾT BẠN (CHẠM ĐỂ CHÉP)', 'FRIEND ID (TAP TO COPY)', 'ID TEMAN'),
                }),
                U('strong', {
                  style: { color: '#0c4a6e' },
                  children: myCode || '---',
                }),
              ],
            }),
            U('button', {
              type: 'button',
              onClick: copyCode,
              class: `cp-action-btn ${copied ? 'green' : 'gold'}`,
              children: copied
                ? [
                    U(cB, { id: 'check', size: 14 }),
                    U('span', { children: trF(rt, 'Đã chép!', 'Copied!', 'Disalin!') }),
                  ]
                : [
                    U('span', { children: '📋' }),
                    U('span', {
                      children: trF(rt, 'Sao chép lời mời', 'Copy Invite', 'Salin Undangan'),
                    }),
                  ],
            }),
          ],
        }),
        U('div', {
          class: 'cp-card-foot-note',
          style: { color: '#0c4a6e' },
          children: trF(
            rt,
            'Chia sẻ mã này cho bạn bè để kết bạn, hoặc nhập mã BAN-XXXXXX của bạn bè để gửi lời mời!',
            'Share this code with friends to connect, or enter their BAN-XXXXXX code to send a request!',
            'Bagikan kode ini ke temanmu atau masukkan kode BAN-XXXXXX mereka untuk berteman!',
          ),
        }),
      ],
    });

  const renderAddFriendBox = () =>
    U('div', {
      class: 'cp-card cp-propose-card',
      children: [
        U('div', {
          class: 'cp-card-head',
          children: [
            U('span', {
              class: 'cp-card-title',
              children: [
                U('span', { style: { fontSize: '16px' }, children: '➕' }),
                U('span', {
                  children: trF(
                    rt,
                    'Thêm Bạn Qua Mã Kết Bạn',
                    'Add Friend by Friend Code',
                    'Tambah Teman via Kode',
                  ),
                }),
              ],
            }),
          ],
        }),
        U('div', {
          class: 'cp-propose-input-row',
          children: [
            U('input', {
              type: 'text',
              maxLength: 12,
              placeholder: trF(
                rt,
                'Nhập mã (VD: BAN-XXXXXX)',
                'Enter code (BAN-XXXXXX)',
                'Kode (BAN-XXXXXX)',
              ),
              value: codeInput,
              onInput: (ev: any) => setCodeInput(ev.currentTarget.value.toUpperCase()),
              onKeyDown: (ev: any) => {
                if (ev.key === 'Enter') {
                  ev.preventDefault();
                  onSendRequest();
                }
              },
              class: 'cp-code-input',
            }),
            U('button', {
              type: 'button',
              disabled: busy || !codeInput.trim() || friends.length >= maxLimit,
              onClick: onSendRequest,
              class: `cp-action-btn ${!busy && codeInput.trim() && friends.length < maxLimit ? 'green' : 'disabled'}`,
              children: trF(rt, '🤝 Gửi Lời Mời', '🤝 Send Request', '🤝 Kirim Permintaan'),
            }),
          ],
        }),
      ],
    });

  const renderFriendsListTab = () =>
    U('div', {
      class: 'cp-section-stack',
      children: [
        renderMyCodeCard(),

        // Nếu có lời mời kết bạn đang chờ, hiển thị thanh nhắc nhanh ngay trên đầu danh sách
        inReqs.length > 0 &&
          U('div', {
            class: 'cp-incoming-card',
            style: {
              background: 'linear-gradient(180deg, #fef9c3 0%, #fde68a 100%)',
              borderColor: '#b45309',
              boxShadow: '0 4px 0 #78350f',
            },
            children: [
              U('div', {
                class: 'cp-incoming-head',
                style: { color: '#92400e', justifyContent: 'space-between' },
                children: [
                  U('span', {
                    children: `💌 ${trF(
                      rt,
                      `Bạn có ${inReqs.length} lời mời kết bạn mới!`,
                      `You have ${inReqs.length} new friend request(s)!`,
                      `Ada ${inReqs.length} permintaan pertemanan baru!`,
                    )}`,
                  }),
                  U('button', {
                    type: 'button',
                    class: 'cp-action-btn gold',
                    style: { padding: '4px 10px', fontSize: '11px' },
                    onClick: () => {
                      H.play('tap');
                      setTab('requests');
                    },
                    children: trF(rt, 'Xem ngay ›', 'View ›', 'Lihat ›'),
                  }),
                ],
              }),
            ],
          }),

        // Danh sách bạn bè hiện tại
        U('div', {
          class: 'cp-card',
          children: [
            U('div', {
              class: 'cp-card-head',
              children: [
                U('span', {
                  class: 'cp-card-title',
                  children: [
                    U('span', { style: { fontSize: '16px' }, children: '🏪' }),
                    U('span', {
                      children: trF(
                        rt,
                        `Danh Sách Bạn Bè (${friends.length}/${maxLimit})`,
                        `Friend List (${friends.length}/${maxLimit})`,
                        `Daftar Teman (${friends.length}/${maxLimit})`,
                      ),
                    }),
                  ],
                }),
                U('button', {
                  type: 'button',
                  class: 'cp-link-pill gold',
                  onClick: () => {
                    H.play('tap');
                    setTab('add');
                  },
                  children: trF(rt, '+ Thêm bạn ›', '+ Add Friend ›', '+ Tambah ›'),
                }),
              ],
            }),

            friends.length === 0
              ? U('div', {
                  class: 'cp-no-ring-box',
                  children: [
                    U('div', {
                      style: { fontSize: '32px', lineHeight: 1 },
                      children: '🤝',
                    }),
                    U('div', {
                      class: 'cp-no-ring-txt',
                      children: [
                        U('b', {
                          children: trF(
                            rt,
                            'Chưa có người bạn nào trong danh sách!',
                            'Your friend list is currently empty!',
                            'Daftar temanmu masih kosong!',
                          ),
                        }),
                        U('span', {
                          children: trF(
                            rt,
                            'Hãy sao chép Mã Kết Bạn gửi cho bạn bè hoặc bấm sang mục Thêm Bạn để nhập mã kết nối ngay nha.',
                            'Share your Friend Code or switch to Add Friend tab to enter a friend code.',
                            'Bagikan Kode Temanmu atau masuk ke tab Tambah Teman.',
                          ),
                        }),
                      ],
                    }),
                    U('button', {
                      type: 'button',
                      class: 'cp-action-btn gold block',
                      onClick: () => {
                        H.play('tap');
                        setTab('add');
                      },
                      children: trF(
                        rt,
                        '➕ Nhập Mã Kết Bạn Ngay ›',
                        '➕ Enter Friend Code Now ›',
                        '➕ Masukkan Kode Teman ›',
                      ),
                    }),
                  ],
                })
              : U('div', {
                  class: 'cp-ms-list',
                  children: friends.map((fr) => {
                    const isConfirming = confirmUnfriendUid === fr.uid;
                    return U(
                      'div',
                      {
                        class: 'cp-ms-row',
                        style: {
                          flexDirection: 'column',
                          alignItems: 'stretch',
                          gap: '8px',
                          background: '#fffdf9',
                        },
                        children: [
                          U('div', {
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                            },
                            children: [
                              U('div', {
                                class: 'cp-ms-step-badge',
                                style: {
                                  background: 'linear-gradient(180deg, #bae6fd, #38bdf8)',
                                  width: '42px',
                                  height: '42px',
                                  borderRadius: '12px',
                                },
                                children: [
                                  U('span', { style: { fontSize: '18px' }, children: '🏪' }),
                                  U('small', {
                                    style: { color: '#0c4a6e', fontWeight: 900 },
                                    children: `Lv.${fr.level || 1}`,
                                  }),
                                ],
                              }),
                              U('div', {
                                class: 'cp-ms-info',
                                children: [
                                  U('div', {
                                    class: 'cp-ms-title-row',
                                    children: [
                                      U('b', {
                                        class: 'cp-ms-title',
                                        style: { fontSize: '13.5px' },
                                        children: fr.shopName || 'Tiệm Trái Cây',
                                      }),
                                      U('span', {
                                        class: 'cp-ms-reward-tag',
                                        style: {
                                          background: '#e0f2fe',
                                          borderColor: '#0284c7',
                                          color: '#0369a1',
                                        },
                                        children: fr.friendCode || 'BAN-???',
                                      }),
                                    ],
                                  }),
                                  U('div', {
                                    style: {
                                      display: 'flex',
                                      alignItems: 'center',
                                      flexWrap: 'wrap',
                                      gap: '8px',
                                      fontSize: '12px',
                                      color: '#5c3a2e',
                                      fontFamily: 'var(--font-hand2)',
                                    },
                                    children: [
                                      U('span', {
                                        children: `📅 ${trF(rt, 'Ngày', 'Day', 'Hari')} ${fr.day || 1}`,
                                      }),
                                      U('span', {
                                        style: { color: '#15803d', fontWeight: 800 },
                                        children: `💰 ${P(fr.money || 0)}`,
                                      }),
                                      fr.addedAt > 0 &&
                                        U('span', {
                                          style: { color: '#785a4c' },
                                          children: `🤝 ${fmtDate(fr.addedAt)}`,
                                        }),
                                    ],
                                  }),
                                ],
                              }),
                              !isConfirming &&
                                U('button', {
                                  type: 'button',
                                  disabled: busy,
                                  onClick: () => {
                                    H.play('tap');
                                    setConfirmUnfriendUid(fr.uid);
                                  },
                                  class: 'cp-action-btn paper',
                                  style: { padding: '5px 9px', fontSize: '11px' },
                                  children: trF(rt, 'Hủy KB', 'Unfriend', 'Hapus'),
                                }),
                            ],
                          }),
                          isConfirming &&
                            U('div', {
                              style: {
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                padding: '7px 9px',
                                borderRadius: '10px',
                                background: '#fff1f2',
                                border: '1.5px dashed #e11d48',
                                flexWrap: 'wrap',
                              },
                              children: [
                                U('span', {
                                  style: {
                                    fontSize: '12.5px',
                                    color: '#9f1239',
                                    fontFamily: 'var(--font-hand2)',
                                    flex: 1,
                                  },
                                  children: trF(
                                    rt,
                                    `Hủy kết bạn với tiệm "${fr.shopName}"?`,
                                    `Remove "${fr.shopName}" from friends?`,
                                    `Hapus "${fr.shopName}" dari teman?`,
                                  ),
                                }),
                                U('div', {
                                  style: { display: 'flex', gap: '6px' },
                                  children: [
                                    U('button', {
                                      type: 'button',
                                      onClick: () => setConfirmUnfriendUid(''),
                                      class: 'cp-action-btn paper',
                                      style: { padding: '4px 9px', fontSize: '11px' },
                                      children: trF(rt, 'Giữ lại', 'Keep', 'Batal'),
                                    }),
                                    U('button', {
                                      type: 'button',
                                      disabled: busy,
                                      onClick: () => onUnfriend(fr),
                                      class: 'cp-action-btn danger',
                                      style: { padding: '4px 9px', fontSize: '11px' },
                                      children: trF(rt, 'Xác nhận hủy', 'Confirm', 'Ya, Hapus'),
                                    }),
                                  ],
                                }),
                              ],
                            }),
                        ],
                      },
                      fr.uid,
                    );
                  }),
                }),
          ],
        }),
      ],
    });

  const renderRequestsTab = () =>
    U('div', {
      class: 'cp-section-stack',
      children: [
        // Lời mời kết bạn nhận được
        U('div', {
          class: 'cp-card',
          children: [
            U('div', {
              class: 'cp-card-head',
              children: [
                U('span', {
                  class: 'cp-card-title',
                  children: [
                    U('span', { style: { fontSize: '16px' }, children: '💌' }),
                    U('span', {
                      children: trF(
                        rt,
                        `Lời Mời Kết Bạn Gửi Đến (${inReqs.length})`,
                        `Incoming Friend Requests (${inReqs.length})`,
                        `Permintaan Masuk (${inReqs.length})`,
                      ),
                    }),
                  ],
                }),
              ],
            }),

            inReqs.length === 0
              ? U('div', {
                  style: {
                    padding: '14px 10px',
                    textAlign: 'center',
                    color: '#785a4c',
                    fontFamily: 'var(--font-hand2)',
                    fontSize: '14px',
                  },
                  children: trF(
                    rt,
                    'Hiện chưa có lời mời kết bạn mới nào gửi đến bạn.',
                    'No incoming friend requests at the moment.',
                    'Belum ada permintaan pertemanan masuk.',
                  ),
                })
              : U('div', {
                  class: 'cp-incoming-list',
                  children: inReqs.map((req) =>
                    U(
                      'div',
                      {
                        class: 'cp-proposal-item',
                        children: [
                          U('div', {
                            class: 'cp-proposal-top',
                            children: [
                              U('div', {
                                class: 'cp-proposal-ring-box',
                                style: {
                                  background: 'radial-gradient(circle, #e0f2fe, #7dd3fc)',
                                  fontSize: '22px',
                                },
                                children: '🤝',
                              }),
                              U('div', {
                                class: 'cp-proposal-meta',
                                children: [
                                  U('div', {
                                    class: 'cp-proposal-sender',
                                    children: trF(
                                      rt,
                                      `Chủ tiệm "${req.fromShop}" muốn kết bạn!`,
                                      `"${req.fromShop}" wants to be friends!`,
                                      `Pemilik "${req.fromShop}" ingin berteman!`,
                                    ),
                                  }),
                                  U('div', {
                                    class: 'cp-proposal-ring-tag',
                                    style: { color: '#0369a1' },
                                    children: `${req.fromCode} · Lv.${req.fromLevel || 1} · ${trF(rt, 'Ngày', 'Day', 'Hari')} ${req.fromDay || 1} · ${P(req.fromMoney || 0)}`,
                                  }),
                                ],
                              }),
                            ],
                          }),
                          U('div', {
                            class: 'cp-proposal-btns',
                            children: [
                              U('button', {
                                type: 'button',
                                disabled: busy || friends.length >= maxLimit,
                                onClick: () => onAccept(req),
                                class: `cp-action-btn flex-1 ${friends.length < maxLimit ? 'green' : 'disabled'}`,
                                children:
                                  friends.length >= maxLimit
                                    ? trF(rt, 'Đã đầy bạn bè', 'Friend List Full', 'Penuh')
                                    : trF(rt, '✓ Đồng Ý Kết Bạn', '✓ Accept', '✓ Terima'),
                              }),
                              U('button', {
                                type: 'button',
                                disabled: busy,
                                onClick: () => onDecline(req),
                                class: 'cp-action-btn paper',
                                children: trF(rt, 'Từ chối', 'Decline', 'Tolak'),
                              }),
                            ],
                          }),
                        ],
                      },
                      req.fromUid,
                    ),
                  ),
                }),
          ],
        }),

        // Lời mời đã gửi đi
        U('div', {
          class: 'cp-card',
          children: [
            U('div', {
              class: 'cp-card-head',
              children: [
                U('span', {
                  class: 'cp-card-title',
                  children: [
                    U('span', { style: { fontSize: '16px' }, children: '📤' }),
                    U('span', {
                      children: trF(
                        rt,
                        `Lời Mời Đã Gửi Đi (${outReqs.length})`,
                        `Sent Friend Requests (${outReqs.length})`,
                        `Permintaan Terkirim (${outReqs.length})`,
                      ),
                    }),
                  ],
                }),
              ],
            }),

            outReqs.length === 0
              ? U('div', {
                  style: {
                    padding: '12px 10px',
                    textAlign: 'center',
                    color: '#785a4c',
                    fontFamily: 'var(--font-hand2)',
                    fontSize: '14px',
                  },
                  children: trF(
                    rt,
                    'Bạn không có lời mời kết bạn nào đang chờ phản hồi.',
                    'You have no pending outgoing friend requests.',
                    'Tidak ada permintaan terkirim yang menunggu.',
                  ),
                })
              : U('div', {
                  class: 'cp-ms-list',
                  children: outReqs.map((req) =>
                    U(
                      'div',
                      {
                        class: 'cp-ms-row',
                        children: [
                          U('div', {
                            class: 'cp-ms-step-badge',
                            style: { background: '#fef3c7' },
                            children: U('span', { style: { fontSize: '17px' }, children: '⏳' }),
                          }),
                          U('div', {
                            class: 'cp-ms-info',
                            children: [
                              U('b', {
                                class: 'cp-ms-title',
                                children: trF(
                                  rt,
                                  `Đang chờ mã ${req.toCode || 'Đối phương'} đồng ý`,
                                  `Waiting for ${req.toCode || 'Partner'} to accept`,
                                  `Menunggu ${req.toCode || 'Teman'} menerima`,
                                ),
                              }),
                              U('small', {
                                style: { fontSize: '11.5px', color: '#785a4c' },
                                children: `${trF(rt, 'Gửi ngày', 'Sent', 'Dikirim')}: ${fmtDate(req.createdAt)}`,
                              }),
                            ],
                          }),
                          U('button', {
                            type: 'button',
                            disabled: busy,
                            onClick: () => onCancelOut(req),
                            class: 'cp-action-btn paper',
                            style: { padding: '5px 9px', fontSize: '11px' },
                            children: trF(rt, 'Thu hồi', 'Cancel', 'Batal'),
                          }),
                        ],
                      },
                      req.toUid,
                    ),
                  ),
                }),
          ],
        }),
      ],
    });

  const renderAddTab = () =>
    U('div', {
      class: 'cp-section-stack',
      children: [renderMyCodeCard(), renderAddFriendBox()],
    });

  const contentBody = U(C, {
    children: [
      !user
        ? U('div', {
            class: 'cp-card cp-signin-card',
            children: [
              U('div', {
                class: 'cp-signin-head',
                children: [
                  U('div', {
                    style: {
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      border: '2.5px solid #2b1d16',
                      background: '#e0f2fe',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      flexShrink: 0,
                    },
                    children: '🤝',
                  }),
                  U('div', {
                    children: [
                      U('h4', {
                        style: { color: '#0c4a6e' },
                        children: trF(
                          rt,
                          'Đăng Nhập Google Để Kết Bạn Chủ Tiệm',
                          'Sign In with Google to Add Shop Friends',
                          'Login Google untuk Menambah Teman',
                        ),
                      }),
                      U('p', {
                        children: trF(
                          rt,
                          'Mỗi tài khoản Google sẽ được cấp 1 Mã Kết Bạn (BAN-XXXXXX) duy nhất để kết nối và theo dõi tiến độ tiệm của bạn bè theo thời gian thực!',
                          'Each Google account receives a unique Friend Code (BAN-XXXXXX) to connect with fellow shopkeepers in real time!',
                          'Setiap akun Google mendapat Kode Teman unik (BAN-XXXXXX) secara real-time!',
                        ),
                      }),
                    ],
                  }),
                ],
              }),
              CloudAccountSection ? U(CloudAccountSection, { compact: false }) : null,
            ],
          })
        : U(C, {
            children: [
              // 3 Tabs chuyển đổi
              U('div', {
                class: 'cp-tabs cp-tabs-3',
                children: [
                  U('button', {
                    type: 'button',
                    class: `cp-tab-btn ${tab === 'list' ? 'active' : ''}`,
                    onClick: () => {
                      H.play('tap');
                      setTab('list');
                    },
                    children: [
                      U('span', { children: '🤝' }),
                      U('span', {
                        children: trF(
                          rt,
                          `Bạn Bè (${friends.length})`,
                          `Friends (${friends.length})`,
                          `Teman (${friends.length})`,
                        ),
                      }),
                    ],
                  }),
                  U('button', {
                    type: 'button',
                    class: `cp-tab-btn ${tab === 'requests' ? 'active' : ''}`,
                    onClick: () => {
                      H.play('tap');
                      setTab('requests');
                    },
                    children: [
                      U('span', { children: '💌' }),
                      U('span', { children: trF(rt, 'Lời Mời', 'Requests', 'Permintaan') }),
                      inReqs.length > 0 &&
                        U('span', {
                          class: 'cp-tab-badge',
                          children: String(inReqs.length),
                        }),
                    ],
                  }),
                  U('button', {
                    type: 'button',
                    class: `cp-tab-btn ${tab === 'add' ? 'active' : ''}`,
                    onClick: () => {
                      H.play('tap');
                      setTab('add');
                    },
                    children: [
                      U('span', { children: '➕' }),
                      U('span', { children: trF(rt, 'Thêm Bạn', 'Add Friend', 'Tambah') }),
                    ],
                  }),
                ],
              }),

              tab === 'requests'
                ? renderRequestsTab()
                : tab === 'add'
                ? renderAddTab()
                : renderFriendsListTab(),
            ],
          }),
    ],
  });

  return U('div', {
    class: 'lb-fixed-overlay cp-overlay',
    role: 'dialog',
    'aria-modal': 'true',
    onClick: (ev: any) => {
      if (ev.target === ev.currentTarget) {
        H.play('tap');
        props.onClose?.();
      }
    },
    children: U('div', {
      class: 'cp-modal-shell',
      onClick: (ev: any) => ev.stopPropagation(),
      children: [
        // HEADER
        U('div', {
          class: 'cp-modal-header',
          style: {
            background: 'linear-gradient(135deg, #0c4a6e 0%, #0369a1 52%, #0284c7 100%)',
          },
          children: [
            U('div', {
              class: 'cp-modal-emblem',
              style: {
                background: 'radial-gradient(circle at 30% 30%, #e0f2fe, #38bdf8)',
                fontSize: '22px',
              },
              children: '🤝',
            }),
            U('div', {
              class: 'cp-modal-title-col',
              children: [
                U('div', {
                  class: 'cp-modal-kicker',
                  children: `🤝 ${trF(
                    rt,
                    'HỘI CHỦ TIỆM TRÁI CÂY',
                    'FRUIT SHOPKEEPERS CLUB',
                    'KLUB PEMILIK TOKO BUAH',
                  )}`,
                }),
                U('div', {
                  class: 'cp-modal-title',
                  children: trF(
                    rt,
                    'KẾT BẠN QUA MÃ KẾT BẠN',
                    'FRIENDS & FRIEND CODE',
                    'TEMAN & KODE TEMAN',
                  ),
                }),
              ],
            }),
            U('button', {
              type: 'button',
              disabled: busy,
              'aria-label': trF(rt, 'Làm mới', 'Refresh', 'Muat ulang'),
              onClick: () => {
                H.play('tap');
                t?.refreshFriendState?.();
              },
              class: 'cp-head-btn refresh',
              children: busy
                ? U(EB, { id: 'ui.clock', px: 18 })
                : U('svg', {
                    width: 18,
                    height: 18,
                    viewBox: '0 0 16 16',
                    children: [
                      U('path', {
                        d: 'M13.5 8a5.5 5.5 0 1 1-1.6-3.9L14 2v4.5H9.5l1.6-1.6A3.7 3.7 0 1 0 11.7 8h1.8z',
                        fill: '#ffffff',
                      }),
                    ],
                  }),
            }),
            U('button', {
              type: 'button',
              'aria-label': trF(rt, 'Đóng', 'Close', 'Tutup'),
              onClick: () => {
                H.play('tap');
                props.onClose?.();
              },
              class: 'cp-head-btn close',
              children: U(EB, { id: 'ui.cross', px: 18 }),
            }),
          ],
        }),

        // BODY
        U('div', {
          class: 'cp-modal-body',
          children: contentBody,
        }),
      ],
    }),
  });
}

if (typeof window !== 'undefined') {
  (window as any).__TTC_FRIENDS = { renderFriendsModal };
}
