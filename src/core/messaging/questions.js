// 清單的一項可拆成多條中英文問題。field 連接到資料收集欄位，改文案時要保留正確的配對鍵。
export const englishNames = {
  hke: 'HK Electric',
  hkeNew: 'HK Electric new supply',
  hkeOut: 'HK Electric account closure',
  clp: 'CLP',
  clpOut: 'CLP account closure',
  water: 'Water Supplies Department',
  waterOut: 'water account closure',
  gas: 'Towngas',
  gasOut: 'Towngas account closure',
}
const corrections = {
  資料不完整: 'missing information',
  姓名不符: 'name mismatch',
  英文拼寫不同: 'spelling mismatch',
  相片模糊: 'unclear photo',
  文件已過期: 'expired document',
  日期有誤: 'incorrect date',
  資料不一致: 'inconsistent information',
}
const address = [
  '請提供單位嘅完整地址，包括座數、樓層同室號。',
  'What is the full service address, including block, floor and flat?',
  'address',
]
const postal = [
  '郵遞地址同單位地址一樣嗎？如不同，請提供郵遞地址。',
  'Is the postal address the same as the property address? If not, what is it?',
  'postal',
]
const english = [
  '請按證件填寫英文姓名。',
  'What is your full name in English as shown on your ID?',
  'en',
]
const chinese = [
  '中文姓名按證件點寫？如冇可略過。',
  'What is your Chinese name as shown on your ID, if any?',
  'zh',
]
const phone = [
  '申請時用邊個聯絡電話？外地號碼請加區號。',
  'Which contact number should be used for the application? Include the country code if overseas.',
  'applicationPhone',
]
const gasPhone = [
  '煤氣網上申請要填 8 位登記人電話號碼，你有香港號碼嗎？只有外地號碼請註明。',
  'Do you have an 8-digit Hong Kong phone number for the registered customer? Let me know if you only have an overseas number.',
  'applicationPhone',
]
const visit = [
  '邊日、咩時段方便開門？請提供首選同後備時間，申請時再確認有冇位。',
  'When can someone provide access? Please give a preferred and a backup time. Slots depend on availability when applying.',
]
const routes = {
  online: [
    '係咪以個人名義申請住宅用水或沖廁用水？',
    'Are you applying as an individual for domestic or flushing water?',
  ],
  first: [
    '管理處或發展商點安排首次供水同裝錶？',
    'What has management or the developer advised about the first supply and meter installation?',
  ],
  joint: [
    '可唔可以聯絡另一方一齊核對水錶同簽 WWO 1145？',
    'Can both parties check the water meter and sign WWO 1145 together?',
  ],
  closed: [
    '前戶已申請結束帳戶嗎？水錶仲喺唔喺度？',
    'Has the previous customer applied to close the account, and is the meter still in place?',
  ],
  removed: [
    '水錶拆咗未？水務署點安排重新接駁？',
    'Has the meter been removed? What has WSD advised about reconnection?',
  ],
  self: [
    '你方便自己喺中電網站或 App 登入中電 One，完成身份驗證同申請嗎？',
    'Can you sign in to CLP One on the website or app and complete verification and the application yourself?',
  ],
  agent: [
    '你同意我代交中電申請，再由你親自開驗證電郵、登入中電 One 完成申請嗎？',
    'May I start your CLP application for you? You will need to follow the verification email and sign in to CLP One to finish.',
  ],
  paper: [
    '你方便簽署中電住宅申請表，再郵寄或交回服務中心嗎？',
    'Can you sign the CLP residential form and return it by post or at a service centre?',
  ],
  centre: [
    '你打算致電中電，定親身到服務中心辦理？',
    'Will you call CLP or visit a service centre?',
  ],
  connect: visit,
  inspection: visit,
  keep: visit,
  remove: visit,
  changed: [
    '單位嘅電力裝置或負荷有咩改動？',
    'What changes have been made to the installation or electrical load?',
  ],
  disconnected: ['單位由邊日開始停電？', 'When was the supply disconnected?'],
  transfer: ['新客戶轉名生效日確認咗未？', 'Has the new customer’s transfer date been confirmed?'],
  close: [
    '你會點樣辦理結戶同最後抄錶？',
    'How will you arrange account closure and the final meter reading?',
  ],
  member: ['你方便登入中電 One 辦理結戶嗎？', 'Can you sign in to CLP One to close the account?'],
  guest: [
    '唔用中電 One 結戶會以支票退款，收件安排確認咗未？',
    'Without CLP One, the refund will be by cheque. Have you arranged to receive it?',
  ],
}
const billing = {
  hke: [
    ['電費單想用中文定英文？', 'Would you prefer your bills in Chinese or English?', '賬單語言'],
    [
      '除咗電子賬單，仲需唔需要郵寄紙本電費單？',
      'Would you also like a paper bill by post?',
      '加寄紙本電費單',
    ],
    [
      '想喺電子賬單電郵顯示定隱藏供電地址？',
      'Should the billing email show or hide your service address?',
      '電郵內的供電地址',
    ],
    [
      '有冇打算申請自動轉賬？授權會另外辦理。',
      'Would you like to apply for autopay? Authorisation is separate.',
      '自動轉賬意向',
    ],
  ],
  water: [
    [
      '水費帳單想用中文定英文？',
      'Would you prefer your water bills in Chinese or English?',
      '帳單語言',
    ],
    [
      '想用電郵定其他方式收水費帳單？',
      'How would you like to receive your water bills?',
      '接收帳單方式',
    ],
  ],
  gas: [
    [
      '單位屬公屋定私人住宅？按金以煤氣公司通知為準。',
      'Is the property public or private housing? Towngas will confirm the deposit.',
    ],
  ],
  clp: [
    [
      '中電按金同收賬單安排有冇需要跟進？',
      'Do you need help with the CLP deposit or billing arrangements?',
    ],
  ],
  hkeNew: [
    [
      '想點收電費單，用中文定英文？有冇打算申請自動轉賬？',
      'How would you like to receive bills, in which language, and would you like autopay?',
    ],
  ],
}
function prompts(work, row, combined) {
  const { service: s, path, records: r = {}, bill = {} } = work
  const outbound = s.endsWith('Out')
  switch (row.id) {
    case 'account':
      if (outbound)
        return [
          address,
          [
            '原賬戶登記資料同最後一張賬單對得上嗎？',
            'Do the registered account details match the latest bill?',
            'account',
          ],
        ]
      if (s === 'hke')
        return [
          address,
          [
            '方便提供現有賬戶號碼、註冊客戶姓名，定用租約等文件向港燈證明地址？',
            'Can you use the current account number, registered name or supporting documents such as a lease for HK Electric?',
            'account',
          ],
        ]
      if (s === 'clp')
        return [
          address,
          [
            '單位有電錶同供電嗎？仲有冇人登記緊？',
            'Is a meter installed with an active supply? Is anyone still registered?',
          ],
        ]
      if (s === 'gas' && !path)
        return [address, ['單位接駁咗煤氣未？', 'Is Towngas already connected?']]
      if (s === 'water' && !['first', 'removed'].includes(path))
        return [
          address,
          ['水錶編號係幾多？唔清楚可留空。', 'What is the water meter number, if known?', 'meter'],
          ...(!path || path === 'online'
            ? [
                [
                  '前戶已經申請結束帳戶未？',
                  'Has the previous customer applied to close the account?',
                ],
              ]
            : []),
        ]
      return [address]
    case 'date': {
      const label = combined
        ? '生效日期'
        : outbound
          ? '結戶日期'
          : s === 'water'
            ? '承接用水帳戶的生效日期'
            : s === 'gas'
              ? '開戶日期'
              : s === 'hkeNew'
                ? '供電日期'
                : '轉名生效日期'
      const day = work.date
      return [
        [
          day ? label + '定喺 ' + day + '，啱唔啱？' : '想揀邊日做' + label + '？（日／月／年）',
          day
            ? 'Is ' + day + ' the correct effective date?'
            : 'What effective date would you like (DD/MM/YYYY)?',
        ],
      ]
    }
    case 'name':
      if (s === 'water')
        return [
          ['想我哋點稱呼你？請填稱謂。', 'What is your preferred title?', 'title'],
          [
            '姓（英文）按證件點寫？',
            'What is your surname in English as shown on your ID?',
            'surname',
          ],
          [
            '名（英文）按證件點寫？',
            'What are your given names in English as shown on your ID?',
            'given',
          ],
          chinese,
        ]
      return s === 'hke' ? [chinese, english] : [english]
    case 'contact': {
      if (s === 'hke')
        return [
          phone,
          [
            '你方便用邊個電郵親自驗證同收電子賬單？',
            'Which email can you access to verify your details and receive bills?',
            'email',
          ],
        ]
      if (s === 'clp' && path === 'agent')
        return [
          [
            '中電驗證電郵寄去邊個電郵地址，方便你本人查收？',
            'Which email address can you access for CLP verification?',
            'email',
          ],
          [
            '有香港手提電話嗎？如有請填 8 位號碼，冇可留空。',
            'If available, what is your 8-digit Hong Kong mobile number? You can leave this blank.',
            'applicationPhone',
          ],
        ]
      if (s === 'clp' && path === 'paper')
        return [
          [
            '紙本要填手提電話號碼，請提供連區號嘅號碼。',
            'Which mobile number should go on the paper form? Include the country code.',
            'applicationPhone',
          ],
          postal,
        ]
      if (s === 'clp' && path === 'self')
        return [
          [
            '你會用電郵定香港手機登入中電 One？',
            'Will you sign in to CLP One using email or a Hong Kong mobile number?',
          ],
        ]
      if (!path && ['gas', 'water'].includes(s))
        return [
          [
            '聯絡方式想用邊個電話？外地號碼請加區號。',
            'Which phone number should we use, including the country code if overseas?',
            'applicationPhone',
          ],
          postal,
        ]
      return [s === 'gas' || s === 'gasOut' ? gasPhone : phone, postal]
    }
    case 'address':
      return [postal]
    case 'lease':
      return [
        s === 'clp'
          ? [
              '如中電要求物業證明，最近期租約或買賣合約可即時交定要補交？',
              'If CLP needs proof of occupancy, can you submit the latest lease or sale agreement now or will you need more time?',
            ]
          : [
              '完整租約或臨時買賣合約副本準備好交畀煤氣公司未？',
              'Is a copy of the full lease or provisional sale agreement ready for Towngas?',
            ],
      ]
    case 'billing': {
      const result = billing[s] || [
        [
          '最後賬單同按金退款安排確認好未？',
          'Have you confirmed the final bill and deposit refund arrangements?',
        ],
      ]
      if (s === 'water' && (bill.接收帳單方式 === '電郵' || r.billing?.includes('電郵')))
        return [
          ...result,
          ['水費收單電郵用邊個地址？', 'Which billing email should WSD use?', 'billEmail'],
        ]
      return result
    }
    case 'remove':
      return [['有邊啲爐具需要拆除？', 'Which appliances need to be removed?'], visit]
    default:
      return routes[row.id] ? [routes[row.id]] : []
  }
}

export function questions(work, row, combined = false, language = 'zh') {
  const en = language === 'en'
  const t = work.tracking
  const items = prompts(work, row, combined)
  return items
    .filter((item) => {
      if (
        item === visit &&
        (['none', 'booked', 'done'].includes(t?.visit) ||
          ((work.records?.visitPreference || (t?.first && t.backup)) && t?.visit !== 'full'))
      )
        return false
      const key = item[2]
      return row.reason || !key || !(work.records?.[key] || work.bill?.[key])
    })
    .map((item) => {
      const [zh, english, field] = item
      let question = en ? english : zh
      if (item === visit && t?.visit === 'full')
        question = en
          ? 'The requested slot is full. What other times could someone provide access?'
          : '原定時段已滿，仲有邊日、咩時段方便開門？'
      if (row.reason)
        question = en
          ? 'Please check again (' +
            (corrections[row.reason] || 'details need updating') +
            '). ' +
            question
          : '請再確認（' + row.reason + '）' + question
      return { question, field: item === visit ? 'visitPreference' : field }
    })
}

// Direct questions about a live application never go through an unapproved relay.
export function progressQuestions(work, language) {
  const t = work.tracking
  if (!t || t.stage === 'cancelled') return []
  const list = []
  function ask(zh, en, field) {
    list.push({ question: language === 'en' ? en : zh, field })
  }
  if (t.issue === 'email')
    ask(
      '有冇喺垃圾郵件搵到驗證電郵？如果仍然收唔到，麻煩通知我。',
      'Could you check your spam folder and let me know if the verification email is still missing?',
    )
  else if (t.stage === 'client')
    ask(
      '收到中電驗證電郵後，你完成咗登入同餘下申請步驟未？',
      'Have you followed the CLP verification email, signed in and completed the remaining steps?',
    )
  if (t.issue === 'documents')
    ask(
      '仲欠嘅文件預計幾時可以交畀機構？',
      'When will you be able to submit the outstanding documents to the utility?',
    )
  if (t.issue === 'contact')
    ask(
      '辦理申請時可以用邊個聯絡電話？',
      'Which phone number can the utility use to contact you?',
      'applicationPhone',
    )
  if (t.visit === 'full')
    ask(
      '原定時段已滿，仲有邊日、咩時段方便開門？',
      'The requested slot is full. What other times could someone provide access?',
      'visitPreference',
    )
  else if (
    (t.visit === 'pending' || t.issue === 'unavailable') &&
    !(t.first && t.backup) &&
    !work.records?.visitPreference
  )
    ask(visit[0], visit[1], 'visitPreference')
  return list
}
