const crypto = require('crypto');
const config = require('../config/env');

/**
 * Curated university-level question templates across core subjects.
 * Used as high-precision seeds and blended with dynamic synthesis for any custom topic.
 */
const CURATED_BANKS = [
  {
    match: ['data structures', 'algorithms', 'bst', 'avl', 'tree', 'binary search'],
    questions: [
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'When inserting a new key into a height-balanced AVL tree causes a Left-Right (LR) imbalance at node `Z`, which sequence of rotations restores the AVL balance property in `O(1)` time?',
        options: [
          'A single right rotation around node Z',
          "A left rotation on Z's left child, followed by a right rotation on Z",
          "A right rotation on Z's right child, followed by a left rotation on Z",
          'Two consecutive left rotations starting from the root node'
        ],
        correct_answer: "A left rotation on Z's left child, followed by a right rotation on Z",
        ai_explanation: "An LR imbalance occurs when a node is inserted into the right subtree of Z's left child. First rotating the left child to the left converts the structure into a standard Left-Left case, which is then resolved by a single right rotation on Z."
      },
      {
        type: 'MCQ',
        difficulty: 'Easy',
        prompt: 'Which traversal of a Binary Search Tree visits all keys in non-decreasing sorted order?',
        options: ['Pre-order traversal', 'In-order traversal', 'Post-order traversal', 'Level-order traversal'],
        correct_answer: 'In-order traversal',
        ai_explanation: 'In-order traversal recursively visits the left subtree, then the current node, then the right subtree. Because BST keys satisfy left < node < right, the resulting sequence is sorted ascending.'
      },
      {
        type: 'Short Answer',
        difficulty: 'Medium',
        prompt: 'What is the maximum height of an AVL tree containing 7 nodes (counting edges from root to deepest leaf)?',
        correct_answer: '3',
        keywords: ['3', 'three'],
        ai_explanation: 'The minimum number of nodes in an AVL tree of height h satisfies N(h) = N(h-1) + N(h-2) + 1. With N(0) = 1, N(1) = 2, N(2) = 4, and N(3) = 7, a 7-node AVL tree can reach at most height 3.'
      },
      {
        type: 'True/False',
        difficulty: 'Easy',
        prompt: 'In an AVL tree, the balance factor of every node must remain within the set {-1, 0, +1}.',
        options: ['True', 'False'],
        correct_answer: 'True',
        ai_explanation: 'By definition, an AVL tree is a self-balancing BST where the height difference between the left and right subtrees of any node is at most 1.'
      },
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'What is the worst-case time complexity of searching for a key in an AVL tree with `n` nodes?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correct_answer: 'O(log n)',
        ai_explanation: 'Because AVL rotations keep the height strictly bounded by ~1.44 * log2(n), search always finishes in O(log n) worst-case time.'
      },
      {
        type: 'MCQ',
        difficulty: 'Hard',
        prompt: 'After deleting a node from an AVL tree of height `h`, how many rotations might be required while rebalancing up to the root?',
        options: ['At most 1 rotation', 'At most 2 rotations', 'Up to O(log n) rotations along the ancestor path', 'O(n) rotations across the entire tree'],
        correct_answer: 'Up to O(log n) rotations along the ancestor path',
        ai_explanation: 'Unlike insertion (which stops after at most one single or double rotation), deletion can reduce subtree height and propagate imbalances all the way up to the root, requiring O(log n) rotations.'
      },
      {
        type: 'Short Answer',
        difficulty: 'Medium',
        prompt: 'Explain why a degenerate Binary Search Tree degrades to O(n) lookup time and how self-balancing trees prevent this.',
        correct_answer: 'Inserting sorted keys creates a skewed chain of height n-1; rotations keep height O(log n).',
        keywords: ['skewed', 'height', 'rotation', 'balanced', 'log'],
        ai_explanation: 'Without rebalancing, monotonic insertions produce a linked-list-like tree of height n-1. Self-balancing trees enforce height invariants via local tree rotations after updates.'
      },
      {
        type: 'True/False',
        difficulty: 'Medium',
        prompt: 'A Right-Right (RR) imbalance in an AVL tree requires a double rotation to restore balance.',
        options: ['True', 'False'],
        correct_answer: 'False',
        ai_explanation: 'An RR imbalance is resolved with a single left rotation around the unbalanced node. Only LR and RL cases require double rotations.'
      },
      {
        type: 'Long Answer',
        difficulty: 'Hard',
        prompt: 'Derive the asymptotic upper bound on the height `h` of an `n`-node AVL tree using the recurrence N(h) = N(h-1) + N(h-2) + 1.',
        correct_answer: 'N(h) >= F_{h+3} - 1, where Fibonacci numbers grow exponentially at phi^h, yielding h <= 1.44 log2(n + 2) - 0.328.',
        keywords: ['fibonacci', 'recurrence', 'golden ratio', 'exponential', 'log'],
        ai_explanation: 'Comparing N(h) with Fibonacci numbers shows N(h) = F_{h+3} - 1 >= phi^h / sqrt(5), so taking base-2 logarithms proves h = O(log n) with constant factor ~1.44.'
      },
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'When deleting a BST node that has two children, which replacement node preserves the BST ordering property?',
        options: [
          'Either its in-order predecessor or in-order successor',
          'Its direct left child only',
          'The root of the tree',
          'Any leaf node in the tree'
        ],
        correct_answer: 'Either its in-order predecessor or in-order successor',
        ai_explanation: 'The in-order predecessor (max of left subtree) and in-order successor (min of right subtree) preserve the invariant that all left keys are smaller and all right keys are larger.'
      }
    ]
  },
  {
    match: ['organic chemistry', 'stereochemistry', 'chirality', 'chemistry', 'enantiomer'],
    questions: [
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'What distinguishes a pair of enantiomers from a pair of diastereomers?',
        options: [
          'Enantiomers are non-superimposable mirror images; diastereomers are stereoisomers that are not mirror images',
          'Enantiomers have different boiling points in an achiral solvent',
          'Diastereomers always rotate plane-polarized light by equal and opposite angles',
          'Enantiomers differ in atomic connectivity'
        ],
        correct_answer: 'Enantiomers are non-superimposable mirror images; diastereomers are stereoisomers that are not mirror images',
        ai_explanation: 'Enantiomers have opposite configurations at every stereocenter, making them mirror images with identical achiral physical properties. Diastereomers differ at some but not all stereocenters.'
      },
      {
        type: 'True/False',
        difficulty: 'Easy',
        prompt: 'A meso compound contains stereocenters yet is optically inactive due to an internal plane or center of symmetry.',
        options: ['True', 'False'],
        correct_answer: 'True',
        ai_explanation: 'A meso compound is superimposable on its mirror image because internal symmetry cancels out optical rotation.'
      },
      {
        type: 'Short Answer',
        difficulty: 'Hard',
        prompt: 'According to Cahn-Ingold-Prelog (CIP) priority rules, how is priority assigned when two atoms directly attached to a stereocenter have the same atomic number?',
        correct_answer: 'Compare the atoms attached to each of them in decreasing order of atomic number until a first point of difference is reached.',
        keywords: ['atomic number', 'difference', 'attached', 'outward', 'higher'],
        ai_explanation: 'CIP rules move outward atom by atom along each substituent, listing attached atoms from highest to lowest atomic number until the first point of difference determines priority.'
      },
      {
        type: 'MCQ',
        difficulty: 'Hard',
        prompt: 'A sample has an observed specific rotation of +12.0 deg, while the pure (R)-enantiomer has a specific rotation of +20.0 deg. What is the percentage of the (R)-enantiomer in the mixture?',
        options: ['60%', '80%', '40%', '70%'],
        correct_answer: '80%',
        ai_explanation: 'Enantiomeric excess ee = 12.0 / 20.0 = 60%. The remaining 40% is racemic (20% R + 20% S), so total (R) = 60% + 20% = 80%.'
      },
      {
        type: 'Long Answer',
        difficulty: 'Hard',
        prompt: 'Explain why an SN2 reaction proceeds with Walden inversion of configuration, and describe the transition-state geometry.',
        correct_answer: 'Backside nucleophilic attack occurs 180 degrees opposite the leaving group through a trigonal bipyramidal pentacoordinate transition state, inverting the stereocenter.',
        keywords: ['backside', '180', 'trigonal bipyramidal', 'transition state', 'inversion'],
        ai_explanation: 'In an SN2 mechanism, the nucleophile attacks the sigma* antibonding orbital opposite the leaving group, flattening the carbon into a trigonal bipyramidal transition state and inverting stereochemistry.'
      }
    ]
  },
  {
    match: ['linear algebra', 'eigenvalue', 'eigenvector', 'diagonalization', 'matrix'],
    questions: [
      {
        type: 'MCQ',
        difficulty: 'Easy',
        prompt: 'If `v` is a nonzero eigenvector of matrix `A` corresponding to eigenvalue `lambda`, which equation holds?',
        options: ['Av = lambda v', 'Av = lambda + v', 'A + v = lambda v', 'v^T A = lambda'],
        correct_answer: 'Av = lambda v',
        ai_explanation: 'By definition, an eigenvector v is a nonzero vector whose direction is preserved under transformation by A, scaled by eigenvalue lambda.'
      },
      {
        type: 'True/False',
        difficulty: 'Easy',
        prompt: 'Every n x n matrix with n distinct eigenvalues is diagonalizable over the field containing those eigenvalues.',
        options: ['True', 'False'],
        correct_answer: 'True',
        ai_explanation: 'Eigenvectors corresponding to distinct eigenvalues are linearly independent, giving a full basis of n eigenvectors so A = PDP^-1.'
      },
      {
        type: 'Short Answer',
        difficulty: 'Easy',
        prompt: 'What is the relationship between the trace of a square matrix and its eigenvalues?',
        correct_answer: 'The trace equals the sum of the eigenvalues (counted with algebraic multiplicity).',
        keywords: ['sum', 'eigenvalues', 'equal'],
        ai_explanation: 'From the characteristic polynomial det(A - lambda I), the coefficient of lambda^(n-1) shows that tr(A) = sum of all eigenvalues.'
      },
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'For a real symmetric matrix `A`, which property is guaranteed by the Spectral Theorem?',
        options: [
          'All eigenvalues are real and eigenvectors from distinct eigenspaces are orthogonal',
          'All eigenvalues must be strictly positive',
          'The determinant is always 1',
          'The matrix has rank 1'
        ],
        correct_answer: 'All eigenvalues are real and eigenvectors from distinct eigenspaces are orthogonal',
        ai_explanation: 'Real symmetric matrices are orthogonally diagonalizable: A = Q D Q^T with real eigenvalues and orthonormal eigenvectors.'
      },
      {
        type: 'Long Answer',
        difficulty: 'Medium',
        prompt: 'Describe the conditions required for an n x n matrix `A` to be diagonalizable in terms of algebraic and geometric multiplicities.',
        correct_answer: 'The characteristic polynomial must split into linear factors and for every eigenvalue, geometric multiplicity must equal algebraic multiplicity.',
        keywords: ['algebraic', 'geometric', 'multiplicity', 'equal', 'basis'],
        ai_explanation: 'A matrix is diagonalizable iff there exists an eigenbasis of R^n (or C^n), which happens precisely when the sum of geometric multiplicities equals n, i.e., geometric equals algebraic multiplicity for every eigenvalue.'
      }
    ]
  },
  {
    match: ['macroeconomics', 'monetary policy', 'is-lm', 'economics', 'fiscal'],
    questions: [
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'In the standard IS-LM model, an expansionary monetary policy (open-market purchase) initially shifts which curve and in what direction?',
        options: [
          'LM curve shifts right/down, lowering interest rates and increasing output',
          'IS curve shifts left, raising interest rates',
          'LM curve shifts left/up, raising interest rates',
          'IS curve shifts right while LM remains fixed'
        ],
        correct_answer: 'LM curve shifts right/down, lowering interest rates and increasing output',
        ai_explanation: 'Increasing the money supply lowers the equilibrium interest rate for any given output level (shifting LM right), stimulating investment and raising aggregate output Y.'
      },
      {
        type: 'True/False',
        difficulty: 'Easy',
        prompt: 'The IS curve slopes downward because higher real interest rates reduce planned investment and equilibrium output.',
        options: ['True', 'False'],
        correct_answer: 'True',
        ai_explanation: 'Higher interest rates raise borrowing costs, reducing planned investment I(r) and shifting aggregate expenditure downward via the Keynesian multiplier.'
      },
      {
        type: 'Short Answer',
        difficulty: 'Medium',
        prompt: 'What is the "crowding-out effect" in the IS-LM framework following expansionary fiscal policy?',
        correct_answer: 'Higher government spending raises income and money demand, driving up interest rates and reducing private investment.',
        keywords: ['interest rate', 'investment', 'fiscal', 'government', 'private'],
        ai_explanation: 'An outward IS shift raises output Y and money demand, pushing up r along the upward-sloping LM curve, which partially crowds out interest-sensitive private investment.'
      },
      {
        type: 'MCQ',
        difficulty: 'Medium',
        prompt: 'Under a liquidity trap (horizontal LM curve), which policy is most effective at raising equilibrium output?',
        options: [
          'Expansionary fiscal policy',
          'Open-market bond purchases alone',
          'Raising the reserve requirement',
          'Increasing income taxes'
        ],
        correct_answer: 'Expansionary fiscal policy',
        ai_explanation: 'When interest rates are near the zero lower bound, money and short-term bonds become near-perfect substitutes, making monetary expansion ineffective while fiscal spending avoids crowding out.'
      },
      {
        type: 'Long Answer',
        difficulty: 'Hard',
        prompt: 'Compare the short-run equilibrium effects on output and interest rates of a coordinated monetary-fiscal expansion versus fiscal expansion alone.',
        correct_answer: 'Fiscal expansion alone raises output and interest rates (partial crowding out); accommodating monetary expansion keeps interest rates lower and amplifies output growth.',
        keywords: ['output', 'interest', 'crowding', 'accommodating', 'shift'],
        ai_explanation: 'Shifting IS right raises both Y and r. If the central bank simultaneously shifts LM right to hold r constant, private investment is not crowded out and total output rises by the full multiplier.'
      }
    ]
  },
  {
    match: ['operating systems', 'virtual memory', 'page replacement', 'paging', 'os'],
    questions: [
      {
        type: 'MCQ',
        difficulty: 'Hard',
        prompt: 'Which page replacement algorithm can suffer from Belady\'s Anomaly, where allocating more physical frames increases page faults?',
        options: ['FIFO (First-In, First-Out)', 'LRU (Least Recently Used)', 'Optimal (MIN)', 'LFU with stack property'],
        correct_answer: 'FIFO (First-In, First-Out)',
        ai_explanation: 'FIFO does not satisfy the stack inclusion property, so certain reference strings experience more page faults when given 4 frames instead of 3. LRU and Optimal are stack algorithms and are immune.'
      },
      {
        type: 'Short Answer',
        difficulty: 'Medium',
        prompt: 'What is the purpose of a Translation Lookaside Buffer (TLB) in a paged virtual memory architecture?',
        correct_answer: 'It caches recent virtual-to-physical page translations to avoid extra memory accesses to the page table.',
        keywords: ['cache', 'translation', 'virtual', 'physical', 'page table'],
        ai_explanation: 'A TLB is a fast hardware associative cache storing recent VPN-to-PFN mappings, dramatically reducing effective memory access time.'
      },
      {
        type: 'True/False',
        difficulty: 'Medium',
        prompt: 'Thrashing occurs when a process spends more time paging frames in and out of disk than executing instructions.',
        options: ['True', 'False'],
        correct_answer: 'True',
        ai_explanation: 'When the sum of active working sets exceeds physical RAM, continuous page faults plummet CPU utilization—a condition called thrashing.'
      },
      {
        type: 'MCQ',
        difficulty: 'Hard',
        prompt: 'A system uses 32-bit virtual addresses and 4 KB pages. How many bits represent the page offset?',
        options: ['10 bits', '12 bits', '16 bits', '20 bits'],
        correct_answer: '12 bits',
        ai_explanation: 'Since 4 KB = 4096 = 2^12 bytes, 12 bits are needed to address every byte within a page, leaving 20 bits for the virtual page number.'
      },
      {
        type: 'Long Answer',
        difficulty: 'Hard',
        prompt: 'Explain how multi-level page tables reduce per-process memory overhead compared to a flat single-level page table.',
        correct_answer: 'Multi-level page tables allocate inner page-table pages only for virtual address regions actually mapped, avoiding huge contiguous tables for sparse address spaces.',
        keywords: ['sparse', 'allocate', 'contiguous', 'mapped', 'directory'],
        ai_explanation: 'A flat 32-bit or 64-bit page table reserves entries for unallocated address holes. Hierarchical page directories skip unmapped subtrees, saving megabytes per process.'
      }
    ]
  }
];

function buildDynamicQuestion(subject, topic, difficulty, qType, index) {
  const diffTone =
    difficulty === 'Easy'
      ? 'foundational definition and core mechanism'
      : difficulty === 'Hard'
        ? 'edge-case analysis, formal trade-off, and multi-step reasoning'
        : 'applied problem-solving and conceptual behavior';

  const variant = index % 5;

  if (qType === 'True/False') {
    const tfTemplates = [
      {
        prompt: `In ${subject}, accurately applying ${topic} requires verifying boundary assumptions before optimizing for ${diffTone}.`,
        correct_answer: 'True',
        ai_explanation: `In ${subject}, ${topic} relies on explicit preconditions; checking boundary assumptions ensures valid conclusions under ${difficulty.toLowerCase()}-level problems.`
      },
      {
        prompt: `When working with ${topic} in ${subject}, intermediate state invariants can be safely ignored if the final output format matches.`,
        correct_answer: 'False',
        ai_explanation: `Intermediate invariants in ${topic} guarantee correctness across all valid inputs, not just isolated cases. Violating them introduces subtle errors.`
      },
      {
        prompt: `Under ${difficulty.toLowerCase()} exam scenarios in ${subject}, ${topic} directly interacts with neighboring system constraints and trade-offs.`,
        correct_answer: 'True',
        ai_explanation: `Understanding how ${topic} couples with broader ${subject} principles is essential for solving applied questions accurately.`
      }
    ];
    const picked = tfTemplates[variant % tfTemplates.length];
    return {
      type: 'True/False',
      prompt: picked.prompt,
      options: ['True', 'False'],
      correct_answer: picked.correct_answer,
      keywords: null,
      ai_explanation: picked.ai_explanation
    };
  }

  if (qType === 'Short Answer') {
    const saTemplates = [
      {
        prompt: `In 1–3 sentences, define the primary role of ${topic} within ${subject} and state one key assumption it relies on.`,
        correct_answer: `${topic} structures problem-solving in ${subject} by enforcing clear invariants and predictable ${diffTone}.`,
        keywords: [topic.split(' ')[0].toLowerCase(), 'invariant', 'assumption', 'structure', 'principle', 'balance', 'rate', 'complexity']
      },
      {
        prompt: `Identify a common pitfall students make when applying ${topic} in ${subject} and explain how to avoid it.`,
        correct_answer: `A common pitfall is overlooking edge cases or preconditions in ${topic}; verifying constraints step by step prevents errors.`,
        keywords: ['edge', 'constraint', 'condition', 'verify', 'assumption', 'step', 'error']
      },
      {
        prompt: `Give a concrete example demonstrating ${topic} in ${subject} at a ${difficulty.toLowerCase()} level.`,
        correct_answer: `Applying ${topic} to a canonical ${subject} case illustrates how inputs map to verified outputs under ${diffTone}.`,
        keywords: ['example', 'input', 'output', 'case', 'result', 'step']
      }
    ];
    const picked = saTemplates[variant % saTemplates.length];
    return {
      type: 'Short Answer',
      prompt: picked.prompt,
      options: null,
      correct_answer: picked.correct_answer,
      keywords: picked.keywords,
      ai_explanation: `A strong short answer directly links ${topic} to its governing rule in ${subject}, states a valid constraint or example, and stays concise.`
    };
  }

  if (qType === 'Long Answer') {
    return {
      type: 'Long Answer',
      prompt: `Provide a step-by-step analysis of ${topic} in ${subject}. Include (1) formal definitions or governing principles, (2) a worked ${difficulty.toLowerCase()}-level example, and (3) key trade-offs or limitations.`,
      options: null,
      correct_answer: `A complete response defines ${topic} rigorously, walks through each intermediate step of a ${subject} example, and evaluates boundary limitations and trade-offs.`,
      keywords: ['definition', 'example', 'step', 'trade-off', 'limitation', 'analysis', 'because'],
      ai_explanation: `Long-answer questions on ${topic} reward structured reasoning: start from first principles in ${subject}, justify every transition in your worked example, and conclude with assumptions or trade-offs.`
    };
  }

  // MCQ
  const mcqTemplates = [
    {
      prompt: `Which statement most accurately describes the core principle behind ${topic} in ${subject}?`,
      options: [
        `It enforces structured rules and invariants to ensure consistent ${diffTone}`,
        `It bypasses all domain constraints in favor of arbitrary heuristics`,
        `It applies only when input parameters are constant and static`,
        `It eliminates the need to verify boundary or edge conditions`
      ],
      correct_answer: `It enforces structured rules and invariants to ensure consistent ${diffTone}`,
      ai_explanation: `${topic} in ${subject} depends on maintaining clear invariants and verifying boundary conditions rather than relying on unchecked heuristics.`
    },
    {
      prompt: `When analyzing a ${difficulty.toLowerCase()}-level ${subject} problem involving ${topic}, what should be verified first?`,
      options: [
        `Initial preconditions, domain constraints, and baseline parameters`,
        `Only the formatting of the final summary statement`,
        `Unrelated secondary topics outside the problem scope`,
        `Skipping intermediate steps to guess the final constant`
      ],
      correct_answer: `Initial preconditions, domain constraints, and baseline parameters`,
      ai_explanation: `Checking preconditions and constraints at the start prevents propagation errors in subsequent ${topic} steps.`
    },
    {
      prompt: `How does ${topic} improve analytical precision in ${subject}?`,
      options: [
        `By providing a repeatable framework for evaluating ${diffTone}`,
        `By removing all mathematical or conceptual dependencies`,
        `By guaranteeing identical outputs regardless of input state`,
        `By replacing systematic verification with random sampling`
      ],
      correct_answer: `By providing a repeatable framework for evaluating ${diffTone}`,
      ai_explanation: `A repeatable framework lets you decompose complex ${subject} scenarios into verifiable sub-steps.`
    },
    {
      prompt: `Which scenario indicates a misapplication of ${topic} in ${subject}?`,
      options: [
        `Ignoring required preconditions or violating core structural invariants`,
        `Checking edge cases before concluding the solution`,
        `Documenting intermediate state transitions clearly`,
        `Validating the result against an independent check`
      ],
      correct_answer: `Ignoring required preconditions or violating core structural invariants`,
      ai_explanation: `Every method in ${topic} is valid only when its preconditions hold; ignoring them leads to incorrect results.`
    },
    {
      prompt: `In ${subject}, when comparing two approaches to ${topic}, which criterion is most decisive for ${difficulty.toLowerCase()} mastery?`,
      options: [
        `Correctness under constraints combined with efficiency and clarity of justification`,
        `Choosing whichever notation looks shortest without checking validity`,
        `Assuming all edge cases behave identically to the trivial case`,
        `Avoiding step-by-step verification`
      ],
      correct_answer: `Correctness under constraints combined with efficiency and clarity of justification`,
      ai_explanation: `True mastery of ${topic} balances rigorous correctness across edge cases with clear, efficient reasoning.`
    }
  ];

  const picked = mcqTemplates[variant % mcqTemplates.length];
  return {
    type: 'MCQ',
    prompt: picked.prompt,
    options: picked.options,
    correct_answer: picked.correct_answer,
    keywords: null,
    ai_explanation: picked.ai_explanation
  };
}

/**
 * Attempts live LLM generation if GEMINI_API_KEY or OPENAI_API_KEY is configured.
 * Returns null if no key is set or if network/API fails, triggering built-in synthesis.
 */
async function tryExternalLLM({ subject, topic, difficulty, questionTypes, count }) {
  const promptText = `Generate exactly ${count} university-level practice questions for Subject: "${subject}", Topic: "${topic}", Difficulty: "${difficulty}".
Allowed question types: ${questionTypes.join(', ')}.
Return ONLY valid JSON array of objects, each with:
- "type": one of ${JSON.stringify(questionTypes)}
- "prompt": string
- "options": array of 4 strings if MCQ, ["True","False"] if True/False, or null for Short Answer / Long Answer
- "correct_answer": string (must exactly match one of the options if MCQ or True/False)
- "keywords": array of 4-6 lowercase keywords for grading if Short Answer / Long Answer, else null
- "ai_explanation": clear 2-3 sentence step-by-step academic explanation.`;

  try {
    if (config.geminiApiKey) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, count);
        }
      }
    }

    if (config.openaiApiKey) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.openaiApiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: promptText }],
          temperature: 0.7
        })
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content?.replace(/```json|```/g, '').trim();
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, count);
        }
      }
    }
  } catch {
    // Graceful fallback to built-in academic engine
  }
  return null;
}

/**
 * Generates a complete question set for any subject, topic, difficulty, types, and count.
 */
async function generateQuestions({ subject, topic, difficulty, questionTypes, count }) {
  const normalizedTypes = Array.isArray(questionTypes) && questionTypes.length > 0 ? questionTypes : ['MCQ'];
  const targetCount = Math.min(Math.max(Number(count) || 10, 1), 30);

  const llmItems = await tryExternalLLM({
    subject,
    topic,
    difficulty,
    questionTypes: normalizedTypes,
    count: targetCount
  });

  if (llmItems) {
    return llmItems.map((q, idx) => ({
      id: crypto.randomUUID(),
      question_index: idx,
      question_type: normalizedTypes.includes(q.type) ? q.type : normalizedTypes[idx % normalizedTypes.length],
      prompt: String(q.prompt),
      options: Array.isArray(q.options) ? q.options : null,
      correct_answer: String(q.correct_answer),
      keywords: Array.isArray(q.keywords) ? q.keywords : null,
      ai_explanation: String(q.ai_explanation || 'Review the core concept and verify each intermediate step.')
    }));
  }

  // Built-in academic engine: match curated bank first, then fill cleanly with dynamic questions
  const haystack = `${subject} ${topic}`.toLowerCase();
  const matchedBank = CURATED_BANKS.find((bank) =>
    bank.match.some((kw) => haystack.includes(kw))
  );

  const pool = matchedBank
    ? matchedBank.questions.filter((q) => normalizedTypes.includes(q.type))
    : [];

  const results = [];
  const usedPrompts = new Set();

  for (let i = 0; i < targetCount; i++) {
    const desiredType = normalizedTypes[i % normalizedTypes.length];
    const curatedCandidate = pool.find((q) => q.type === desiredType && !usedPrompts.has(q.prompt))
      || pool.find((q) => !usedPrompts.has(q.prompt));

    if (curatedCandidate) {
      usedPrompts.add(curatedCandidate.prompt);
      results.push({
        id: crypto.randomUUID(),
        question_index: i,
        question_type: curatedCandidate.type,
        prompt: curatedCandidate.prompt,
        options: curatedCandidate.options || null,
        correct_answer: curatedCandidate.correct_answer,
        keywords: curatedCandidate.keywords || null,
        ai_explanation: curatedCandidate.ai_explanation
      });
    } else {
      const dyn = buildDynamicQuestion(subject, topic, difficulty, desiredType, i);
      results.push({
        id: crypto.randomUUID(),
        question_index: i,
        question_type: dyn.type,
        prompt: dyn.prompt,
        options: dyn.options,
        correct_answer: dyn.correct_answer,
        keywords: dyn.keywords,
        ai_explanation: dyn.ai_explanation
      });
    }
  }

  return results;
}

module.exports = { generateQuestions, CURATED_BANKS };
