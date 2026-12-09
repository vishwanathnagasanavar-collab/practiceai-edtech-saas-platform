const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { getDb } = require('./database');

const DEFAULT_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBZqyYAkR5uWDmLO40v3Scp2tFmC4HqxjRMabNGBpX8kcTE_tQfFdN1VUs5KBi5KPnfNSqrPUPrkM_-dJqhZkzmpDfx8PiwiQFpcr25HODsKNCcuJnxNe6bgMp2IDsLdjj6VvV-Einkbld9GVe_r_Gpa8fjo9tsH6kKxmzV7VydYAxzcslZOGzKR9oF1G2tOszlNkEsFSc9RT6-MPns54oUtVhXB3D3K8JLQ586nRS9U-yl1mPIL7ch';

function daysAgoIso(days, hour = 14) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
}

async function seedDatabase() {
  const db = await getDb();
  const existingUser = await db.get('SELECT id FROM users LIMIT 1');
  if (existingUser) return;

  const now = new Date().toISOString();
  const userId = 'user-maya-lin';
  const passwordHash = bcrypt.hashSync('practice123', 10);

  await db.run(
    `INSERT INTO users (
      id, full_name, email, password_hash, major, academic_year, avatar_url,
      pref_auto_explanations, pref_show_progress_bar, pref_weekly_digest, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      'Maya Lin',
      'maya.lin@stanford.edu',
      passwordHash,
      'B.S. Computer Science',
      'Junior',
      DEFAULT_AVATAR_URL,
      1,
      1,
      0,
      daysAgoIso(14, 9),
      now
    ]
  );

  const insertSetSql = `
    INSERT INTO practice_sets (
      id, user_id, subject, topic, difficulty, question_types, question_count,
      status, current_question_index, elapsed_seconds, correct_count, score_percent,
      created_at, updated_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const insertQuestionSql = `
    INSERT INTO questions (
      id, practice_set_id, question_index, question_type, prompt, options,
      correct_answer, keywords, ai_explanation, user_answer, is_correct, answered_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  // 1. Completed: Data Structures & Algorithms (10 questions, 8/10 = 80%, today)
  const dsaSetId = 'set-dsa-avl';
  const dsaDate = daysAgoIso(0, 11);
  await db.run(insertSetSql, [
    dsaSetId,
    userId,
    'Data Structures & Algorithms',
    'Binary Search Trees & AVL Rotations',
    'Medium',
    JSON.stringify(['MCQ', 'Short Answer']),
    10,
    'completed',
    9,
    700,
    8,
    80,
    dsaDate,
    dsaDate,
    dsaDate
  ]);

  const dsaQuestions = [
    {
      type: 'MCQ',
      prompt: 'Which traversal of a Binary Search Tree visits all keys in non-decreasing sorted order?',
      options: ['Pre-order traversal', 'In-order traversal', 'Post-order traversal', 'Level-order traversal'],
      correct_answer: 'In-order traversal',
      user_answer: 'In-order traversal',
      is_correct: 1,
      ai_explanation: 'In-order traversal visits the left subtree, current node, and right subtree in order, yielding sorted keys.'
    },
    {
      type: 'MCQ',
      prompt: 'What is the worst-case time complexity of searching for a key in an AVL tree with `n` nodes?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correct_answer: 'O(log n)',
      user_answer: 'O(log n)',
      is_correct: 1,
      ai_explanation: 'AVL rotations guarantee height h = O(log n), bounding search path length logarithmically.'
    },
    {
      type: 'MCQ',
      prompt: 'When inserting a new key into a height-balanced AVL tree causes a Left-Right (LR) imbalance at node `Z`, which sequence of rotations restores the AVL balance property in `O(1)` time?',
      options: [
        'A single right rotation around node Z',
        "A left rotation on Z's left child, followed by a right rotation on Z",
        "A right rotation on Z's right child, followed by a left rotation on Z",
        'Two consecutive left rotations starting from the root node'
      ],
      correct_answer: "A left rotation on Z's left child, followed by a right rotation on Z",
      user_answer: "A left rotation on Z's left child, followed by a right rotation on Z",
      is_correct: 1,
      ai_explanation: "An LR imbalance occurs when a node is inserted into the right subtree of Z's left child. First rotating the left child to the left converts the structure into a standard Left-Left case, which is then resolved by a single right rotation on Z."
    },
    {
      type: 'MCQ',
      prompt: 'Which balance factors are valid for a node in an AVL tree?',
      options: ['{-2, -1, 0, 1, 2}', '{-1, 0, 1}', '{0, 1}', '{-1, 1}'],
      correct_answer: '{-1, 0, 1}',
      user_answer: '{-1, 0, 1}',
      is_correct: 1,
      ai_explanation: 'Every node in an AVL tree must keep height(left) - height(right) within {-1, 0, +1}.'
    },
    {
      type: 'MCQ',
      prompt: 'Which rotation fixes a Right-Right (RR) imbalance at node `Z`?',
      options: [
        'Single left rotation at Z',
        'Single right rotation at Z',
        'Left rotation at Z, then right rotation at child',
        'Right rotation at left child, then left rotation at Z'
      ],
      correct_answer: 'Single left rotation at Z',
      user_answer: 'Single left rotation at Z',
      is_correct: 1,
      ai_explanation: 'An RR imbalance is collinear along the right spine and resolves with a single left rotation around Z.'
    },
    {
      type: 'Short Answer',
      prompt: 'What is the maximum height of an AVL tree containing 7 nodes?',
      options: null,
      correct_answer: '3 (counting edges from root to deepest leaf)',
      keywords: ['3', 'three'],
      user_answer: '4',
      is_correct: 0,
      ai_explanation: 'The minimum number of nodes in an AVL tree of height h satisfies N(h) = N(h-1) + N(h-2) + 1. With N(0) = 1, N(1) = 2, N(2) = 4, and N(3) = 7, a 7-node AVL tree can reach at most height 3.'
    },
    {
      type: 'MCQ',
      prompt: 'When deleting a BST node with two children, which replacement node can safely replace its key?',
      options: [
        'Its in-order successor (minimum of right subtree)',
        'Its left-most leaf across the entire tree',
        'The tree root',
        'Any node with balance factor 0'
      ],
      correct_answer: 'Its in-order successor (minimum of right subtree)',
      user_answer: 'Its in-order successor (minimum of right subtree)',
      is_correct: 1,
      ai_explanation: 'The in-order successor is strictly greater than all left-subtree keys and smaller than all remaining right-subtree keys.'
    },
    {
      type: 'MCQ',
      prompt: 'How many rotations can an AVL insertion trigger at most?',
      options: ['At most 1 single or double rotation', 'Up to O(log n) rotations', 'Up to O(n) rotations', 'Exactly 3 rotations'],
      correct_answer: 'At most 1 single or double rotation',
      user_answer: 'Up to O(log n) rotations',
      is_correct: 0,
      ai_explanation: 'Once the lowest unbalanced ancestor after insertion is rotated, its subtree height returns to its pre-insertion value, so no higher ancestors become unbalanced.'
    },
    {
      type: 'Short Answer',
      prompt: 'Why is an AVL tree height bounded by O(log n)?',
      options: null,
      correct_answer: 'Because minimum node count grows exponentially like Fibonacci numbers with height h.',
      keywords: ['fibonacci', 'exponential', 'log', 'height'],
      user_answer: 'Minimum node count grows like Fibonacci numbers exponentially with height.',
      is_correct: 1,
      ai_explanation: 'Since N(h) >= phi^h / sqrt(5), solving for h yields h <= 1.44 * log2(n), guaranteeing logarithmic height.'
    },
    {
      type: 'MCQ',
      prompt: 'What is the amortized cost of building a balanced BST from an already sorted array of `n` elements in a bottom-up fashion?',
      options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n^2)'],
      correct_answer: 'O(n)',
      user_answer: 'O(n)',
      is_correct: 1,
      ai_explanation: 'Picking the midpoint recursively from a sorted array visits each element once, constructing a balanced BST in O(n) time.'
    }
  ];

  for (let idx = 0; idx < dsaQuestions.length; idx++) {
    const q = dsaQuestions[idx];
    await db.run(insertQuestionSql, [
      crypto.randomUUID(),
      dsaSetId,
      idx,
      q.type,
      q.prompt,
      q.options ? JSON.stringify(q.options) : null,
      q.correct_answer,
      q.keywords ? JSON.stringify(q.keywords) : null,
      q.ai_explanation,
      q.user_answer,
      q.is_correct,
      dsaDate
    ]);
  }

  // 2. Completed: Organic Chemistry (15 questions, 13/15 = 87%, 1 day ago)
  const chemSetId = 'set-ochem-stereo';
  const chemDate = daysAgoIso(1, 16);
  await db.run(insertSetSql, [
    chemSetId,
    userId,
    'Organic Chemistry',
    'Stereochemistry & Chirality',
    'Hard',
    JSON.stringify(['MCQ', 'True/False', 'Short Answer']),
    15,
    'completed',
    14,
    1095,
    13,
    87,
    chemDate,
    chemDate,
    chemDate
  ]);

  for (let i = 0; i < 15; i++) {
    const isCorrect = i < 13 ? 1 : 0;
    await db.run(insertQuestionSql, [
      crypto.randomUUID(),
      chemSetId,
      i,
      i % 3 === 0 ? 'True/False' : 'MCQ',
      i === 0
        ? 'What distinguishes a pair of enantiomers from a pair of diastereomers?'
        : `Stereochemistry & Chirality analysis question ${i + 1}: evaluate CIP priority and optical activity for chiral center configuration.`,
      i % 3 === 0
        ? JSON.stringify(['True', 'False'])
        : JSON.stringify([
            'Non-superimposable mirror images with opposite R/S at all stereocenters',
            'Identical spatial arrangements with different molecular formulas',
            'Constitutional isomers differing in carbon connectivity',
            'Achiral conformers interconverting via free sigma rotation'
          ]),
      i % 3 === 0 ? 'True' : 'Non-superimposable mirror images with opposite R/S at all stereocenters',
      null,
      'Enantiomers invert every stereocenter simultaneously, producing non-superimposable mirror images with equal and opposite optical rotation.',
      isCorrect
        ? (i % 3 === 0 ? 'True' : 'Non-superimposable mirror images with opposite R/S at all stereocenters')
        : (i % 3 === 0 ? 'False' : 'Constitutional isomers differing in carbon connectivity'),
      isCorrect,
      chemDate
    ]);
  }

  // 3. Completed: Linear Algebra (5 questions, 5/5 = 100%, 3 days ago)
  const laSetId = 'set-linalg-eigen';
  const laDate = daysAgoIso(3, 15);
  await db.run(insertSetSql, [
    laSetId,
    userId,
    'Linear Algebra',
    'Eigenvalues & Diagonalization',
    'Easy',
    JSON.stringify(['MCQ', 'True/False']),
    5,
    'completed',
    4,
    365,
    5,
    100,
    laDate,
    laDate,
    laDate
  ]);

  const laPrompts = [
    'If `v` is a nonzero eigenvector of matrix `A` with eigenvalue `lambda`, then Av = lambda v.',
    'Every n x n matrix with n distinct eigenvalues is diagonalizable.',
    'The determinant of an n x n matrix equals the product of its eigenvalues.',
    'For a real symmetric matrix, eigenvectors from distinct eigenspaces are orthogonal.',
    'The trace of a square matrix equals the sum of its eigenvalues.'
  ];
  for (let i = 0; i < laPrompts.length; i++) {
    await db.run(insertQuestionSql, [
      crypto.randomUUID(),
      laSetId,
      i,
      'True/False',
      laPrompts[i],
      JSON.stringify(['True', 'False']),
      'True',
      null,
      'This fundamental property follows directly from the characteristic polynomial det(A - lambda I) = 0 and spectral decomposition.',
      'True',
      1,
      laDate
    ]);
  }

  // 4. In Progress: Macroeconomics (10 questions, currently at index 2 = Question 3 of 10, 2 answered)
  const macroSetId = 'set-macro-islm';
  const macroDate = daysAgoIso(2, 10);
  await db.run(insertSetSql, [
    macroSetId,
    userId,
    'Macroeconomics',
    'Monetary Policy & IS-LM Equilibrium',
    'Medium',
    JSON.stringify(['MCQ', 'True/False', 'Short Answer']),
    10,
    'in_progress',
    2,
    185,
    0,
    null,
    macroDate,
    daysAgoIso(0, 9),
    null
  ]);

  const macroSamples = [
    {
      type: 'MCQ',
      prompt: 'In the IS-LM model, an expansionary open-market purchase shifts which curve?',
      options: [
        'LM curve shifts right, lowering interest rates and increasing output',
        'IS curve shifts left, raising interest rates',
        'LM curve shifts left, lowering output',
        'Neither curve shifts in the short run'
      ],
      correct_answer: 'LM curve shifts right, lowering interest rates and increasing output',
      user_answer: 'LM curve shifts right, lowering interest rates and increasing output',
      answered_at: daysAgoIso(2, 10),
      ai_explanation: 'Higher money supply lowers equilibrium interest rates at each income level, shifting LM right.'
    },
    {
      type: 'True/False',
      prompt: 'The IS curve slopes downward because higher interest rates discourage planned investment.',
      options: ['True', 'False'],
      correct_answer: 'True',
      user_answer: 'True',
      answered_at: daysAgoIso(2, 10),
      ai_explanation: 'Lower investment reduces aggregate demand and equilibrium output via the multiplier.'
    },
    {
      type: 'MCQ',
      prompt: 'Under a liquidity trap (horizontal LM curve), which policy is most effective at expanding output?',
      options: [
        'Expansionary fiscal policy',
        'Open-market bond purchases alone',
        'Raising reserve requirements',
        'Reducing government transfers'
      ],
      correct_answer: 'Expansionary fiscal policy',
      user_answer: null,
      answered_at: null,
      ai_explanation: 'At the zero lower bound, fiscal expansion raises output without crowding out private investment.'
    }
  ];

  for (let i = 0; i < 10; i++) {
    const sample = macroSamples[i];
    if (sample) {
      await db.run(insertQuestionSql, [
        crypto.randomUUID(),
        macroSetId,
        i,
        sample.type,
        sample.prompt,
        sample.options ? JSON.stringify(sample.options) : null,
        sample.correct_answer,
        null,
        sample.ai_explanation,
        sample.user_answer,
        null,
        sample.answered_at
      ]);
    } else {
      await db.run(insertQuestionSql, [
        crypto.randomUUID(),
        macroSetId,
        i,
        'MCQ',
        `Monetary Policy & IS-LM Equilibrium question ${i + 1}: how does central bank intervention affect equilibrium output Y and real rate r?`,
        JSON.stringify([
          'Shifts equilibrium along the goods-money market intersection to raise Y',
          'Freezes nominal GDP permanently',
          'Eliminates money demand sensitivity to income',
          'Forces the IS curve vertical'
        ]),
        'Shifts equilibrium along the goods-money market intersection to raise Y',
        null,
        'Changes in money supply or government spending shift LM or IS until goods and money markets clear simultaneously.',
        null,
        null,
        null
      ]);
    }
  }

  // 5. Completed: Operating Systems (15 questions, 11/15 = 73%, 5 days ago)
  const osSetId = 'set-os-vm';
  const osDate = daysAgoIso(5, 18);
  await db.run(insertSetSql, [
    osSetId,
    userId,
    'Operating Systems',
    'Virtual Memory & Page Replacement',
    'Hard',
    JSON.stringify(['MCQ', 'Short Answer']),
    15,
    'completed',
    14,
    1270,
    11,
    73,
    osDate,
    osDate,
    osDate
  ]);

  for (let i = 0; i < 15; i++) {
    const isCorrect = i < 11 ? 1 : 0;
    await db.run(insertQuestionSql, [
      crypto.randomUUID(),
      osSetId,
      i,
      'MCQ',
      i === 0
        ? "Which page replacement policy can exhibit Belady's Anomaly?"
        : `Virtual Memory & Page Replacement problem ${i + 1}: analyze TLB hit latency and page fault handling.`,
      JSON.stringify(['FIFO (First-In, First-Out)', 'LRU (Least Recently Used)', 'Optimal (MIN)', 'Clock / Second-Chance']),
      'FIFO (First-In, First-Out)',
      null,
      'FIFO is not a stack algorithm, so adding physical frames can paradoxically increase page faults on certain reference strings.',
      isCorrect ? 'FIFO (First-In, First-Out)' : 'LRU (Least Recently Used)',
      isCorrect,
      osDate
    ]);
  }

  const insertNotifSql = `
    INSERT INTO notifications (id, user_id, title, message, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  await db.run(insertNotifSql, [
    crypto.randomUUID(),
    userId,
    'Session Graded: Data Structures & Algorithms',
    'You scored 80% (8 / 10). Review 2 missed explanations.',
    '/results.html?id=set-dsa-avl',
    0,
    dsaDate
  ]);
  await db.run(insertNotifSql, [
    crypto.randomUUID(),
    userId,
    'Unfinished Practice Set',
    'Resume Macroeconomics (Question 3 of 10 remaining).',
    '/practice.html?id=set-macro-islm',
    0,
    daysAgoIso(0, 9)
  ]);
}

module.exports = { seedDatabase, DEFAULT_AVATAR_URL };
