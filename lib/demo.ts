import type { DashboardResult, PipelineStep, CourseModule, WeekEntry, SchoolCandidate } from './types'

type StepCallback = (step: PipelineStep) => void

const DEMO_DATA: Record<string, DashboardResult> = {
  default: {
    school: {
      name: 'Massachusetts Institute of Technology',
      degree: 'B.S. Computer Science',
      source: 'https://ocw.mit.edu',
      whyChosen:
        'MIT OpenCourseWare provides the most comprehensive publicly available CS curriculum, with full syllabuses, lecture notes, and problem sets for every required course.',
    },
    categories: [
      {
        name: 'Core Requirements',
        courses: [
          { code: '6.001', name: 'Structure and Interpretation of Computer Programs', duration: '14 weeks', prerequisites: 'None', tags: ['Programming', 'Fundamentals'] },
          { code: '6.042', name: 'Mathematics for Computer Science', duration: '14 weeks', prerequisites: 'None', tags: ['Math', 'Logic'] },
          { code: '6.004', name: 'Computation Structures', duration: '14 weeks', prerequisites: '6.001', tags: ['Hardware', 'Architecture'] },
          { code: '6.006', name: 'Introduction to Algorithms', duration: '14 weeks', prerequisites: '6.042', tags: ['Algorithms', 'Data Structures'] },
          { code: '6.009', name: 'Fundamentals of Programming', duration: '14 weeks', prerequisites: '6.001', tags: ['Python', 'Software'] },
          { code: '6.031', name: 'Elements of Software Construction', duration: '14 weeks', prerequisites: '6.009', tags: ['Software Engineering', 'Java'] },
          { code: '6.033', name: 'Computer System Engineering', duration: '14 weeks', prerequisites: '6.004', tags: ['Systems', 'Networking'] },
          { code: '6.034', name: 'Artificial Intelligence', duration: '12 weeks', prerequisites: '6.006', tags: ['AI', 'Search'] },
          { code: '6.045', name: 'Computability and Complexity Theory', duration: '14 weeks', prerequisites: '6.042', tags: ['Theory', 'Complexity'] },
          { code: '18.06', name: 'Linear Algebra', duration: '14 weeks', prerequisites: 'None', tags: ['Math', 'Linear Algebra'] },
        ],
      },
      {
        name: 'Electives',
        courses: [
          { code: '6.046', name: 'Design and Analysis of Algorithms', duration: '14 weeks', prerequisites: '6.006', tags: ['Algorithms', 'Advanced'] },
          { code: '6.172', name: 'Performance Engineering of Software Systems', duration: '14 weeks', prerequisites: '6.031', tags: ['Performance', 'C'] },
          { code: '6.824', name: 'Distributed Systems', duration: '14 weeks', prerequisites: '6.033', tags: ['Distributed', 'Systems'] },
          { code: '6.830', name: 'Database Systems', duration: '14 weeks', prerequisites: '6.031', tags: ['Databases', 'SQL'] },
          { code: '6.857', name: 'Network and Computer Security', duration: '14 weeks', prerequisites: '6.033', tags: ['Security', 'Cryptography'] },
          { code: '6.867', name: 'Machine Learning', duration: '14 weeks', prerequisites: '18.06', tags: ['ML', 'Statistics'] },
          { code: '6.837', name: 'Computer Graphics', duration: '14 weeks', prerequisites: '18.06', tags: ['Graphics', 'Rendering'] },
          { code: '6.816', name: 'Multicore Programming', duration: '14 weeks', prerequisites: '6.031', tags: ['Concurrency', 'Java'] },
        ],
      },
      {
        name: 'Specializations',
        courses: [
          { code: '6.UAT', name: 'Oral Communication', duration: '7 weeks', prerequisites: 'None', tags: ['Communication'] },
          { code: '6.UAP', name: 'Undergraduate Advanced Project', duration: '1 semester', prerequisites: 'Senior standing', tags: ['Capstone'] },
          { code: '6.THM', name: 'Bachelor\'s Thesis', duration: '2 semesters', prerequisites: 'Senior standing', tags: ['Research', 'Thesis'] },
        ],
      },
    ],
  },

  economics: {
    school: {
      name: 'Harvard University',
      degree: 'A.B. Economics',
      source: 'https://economics.harvard.edu/undergraduate',
      whyChosen:
        'Harvard\'s Economics department provides a rigorous and publicly documented curriculum combining theory, quantitative methods, and empirical research, with course materials widely available online.',
    },
    categories: [
      {
        name: 'Core Requirements',
        courses: [
          { code: 'ECON 1010A', name: 'Principles of Economics', duration: '14 weeks', prerequisites: 'None', tags: ['Intro', 'Micro'] },
          { code: 'ECON 1010B', name: 'Principles of Macroeconomics', duration: '14 weeks', prerequisites: 'None', tags: ['Intro', 'Macro'] },
          { code: 'ECON 1123', name: 'Introduction to Econometrics', duration: '14 weeks', prerequisites: 'Statistics', tags: ['Econometrics', 'Stats'] },
          { code: 'ECON 1011A', name: 'Intermediate Microeconomics', duration: '14 weeks', prerequisites: 'ECON 1010A', tags: ['Microeconomics', 'Theory'] },
          { code: 'ECON 1011B', name: 'Intermediate Macroeconomics', duration: '14 weeks', prerequisites: 'ECON 1010B', tags: ['Macroeconomics', 'Theory'] },
          { code: 'MATH 1B', name: 'Calculus for Economics', duration: '14 weeks', prerequisites: 'None', tags: ['Math', 'Calculus'] },
          { code: 'STAT 104', name: 'Introduction to Statistics', duration: '14 weeks', prerequisites: 'None', tags: ['Statistics', 'Data'] },
        ],
      },
      {
        name: 'Electives',
        courses: [
          { code: 'ECON 1400', name: 'Economic History', duration: '14 weeks', prerequisites: 'ECON 1010A', tags: ['History', 'Policy'] },
          { code: 'ECON 1420', name: 'Economics of Labor', duration: '14 weeks', prerequisites: 'ECON 1011A', tags: ['Labor', 'Applied'] },
          { code: 'ECON 1450', name: 'Entrepreneurial Finance', duration: '14 weeks', prerequisites: 'ECON 1011A', tags: ['Finance', 'Startups'] },
          { code: 'ECON 1465', name: 'Game Theory', duration: '14 weeks', prerequisites: 'ECON 1011A', tags: ['Game Theory', 'Strategy'] },
          { code: 'ECON 1740', name: 'United States Economic History', duration: '14 weeks', prerequisites: 'ECON 1010A', tags: ['History', 'US'] },
          { code: 'ECON 1800', name: 'International Trade', duration: '14 weeks', prerequisites: 'ECON 1011A', tags: ['Trade', 'International'] },
        ],
      },
      {
        name: 'Specializations',
        courses: [
          { code: 'ECON 985', name: 'Research Seminar', duration: '14 weeks', prerequisites: 'Senior standing', tags: ['Research'] },
          { code: 'ECON 990', name: 'Senior Thesis', duration: '2 semesters', prerequisites: 'Senior standing', tags: ['Thesis', 'Capstone'] },
        ],
      },
    ],
  },

  psychology: {
    school: {
      name: 'Stanford University',
      degree: 'B.S. Psychology',
      source: 'https://psychology.stanford.edu/undergraduate',
      whyChosen:
        'Stanford\'s Psychology program offers a well-documented curriculum spanning clinical, cognitive, and social psychology with access to course syllabuses through their public course catalog.',
    },
    categories: [
      {
        name: 'Core Requirements',
        courses: [
          { code: 'PSYCH 1', name: 'Introduction to Psychology', duration: '10 weeks', prerequisites: 'None', tags: ['Intro', 'Survey'] },
          { code: 'PSYCH 10', name: 'Introduction to Statistical Methods', duration: '10 weeks', prerequisites: 'None', tags: ['Statistics', 'Research'] },
          { code: 'PSYCH 115', name: 'Emotion', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Emotion', 'Affective'] },
          { code: 'PSYCH 135', name: 'Social Psychology', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Social', 'Behavior'] },
          { code: 'PSYCH 30', name: 'Perception', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Perception', 'Cognition'] },
          { code: 'PSYCH 45', name: 'Introduction to Learning and Memory', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Memory', 'Learning'] },
          { code: 'PSYCH 50', name: 'Biopsychology', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Neuroscience', 'Biology'] },
        ],
      },
      {
        name: 'Electives',
        courses: [
          { code: 'PSYCH 139', name: 'Child Development', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Development', 'Children'] },
          { code: 'PSYCH 155', name: 'Abnormal Psychology', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Clinical', 'Disorders'] },
          { code: 'PSYCH 160', name: 'Introduction to Health Psychology', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Health', 'Behavior'] },
          { code: 'PSYCH 195', name: 'Positive Psychology', duration: '10 weeks', prerequisites: 'PSYCH 1', tags: ['Wellbeing', 'Applied'] },
          { code: 'PSYCH 70', name: 'Cognitive Neuroscience', duration: '10 weeks', prerequisites: 'PSYCH 50', tags: ['Neuroscience', 'Cognitive'] },
        ],
      },
      {
        name: 'Specializations',
        courses: [
          { code: 'PSYCH 196', name: 'Supervised Research', duration: '1 quarter', prerequisites: 'Junior standing', tags: ['Research'] },
          { code: 'PSYCH 199', name: 'Senior Honors Thesis', duration: '2 quarters', prerequisites: 'Senior standing', tags: ['Thesis'] },
        ],
      },
    ],
  },
}

const DEMO_SYLLABUSES: Record<string, { textbook: string; objectives: string; weeks: { range: string; topic: string }[]; assignments: string[] }> = {
  '6.001': {
    textbook: 'Structure and Interpretation of Computer Programs by Abelson & Sussman (free online)',
    objectives: 'Master the fundamentals of programming through a functional lens. Students will learn recursive thinking, higher-order functions, data abstraction, and how to manage complexity in large programs using Scheme and Python.',
    weeks: [
      { range: 'Weeks 1–2', topic: 'Building abstractions with procedures — substitution model, recursion' },
      { range: 'Weeks 3–4', topic: 'Higher-order functions, lambda, and closures' },
      { range: 'Weeks 5–6', topic: 'Building abstractions with data — pairs, lists, trees' },
      { range: 'Weeks 7–8', topic: 'Symbolic data, quotation, and metacircular evaluation' },
      { range: 'Weeks 9–10', topic: 'Modularity, objects, and state' },
      { range: 'Weeks 11–12', topic: 'Streams and lazy evaluation' },
      { range: 'Weeks 13–14', topic: 'Metalinguistic abstraction — interpreters and compilation' },
    ],
    assignments: [
      'Problem Set 1: Recursive Processes and Iterative Processes',
      'Problem Set 2: Higher-Order Procedures',
      'Problem Set 3: Data Abstraction and Sequences',
      'Problem Set 4: Symbolic Differentiation',
      'Problem Set 5: The Metacircular Evaluator',
      'Midterm Exam',
      'Problem Set 6: Streams',
      'Final Exam',
    ],
  },
  '6.042': {
    textbook: 'Mathematics for Computer Science by Lehman, Leighton & Meyer (free PDF at MIT OCW)',
    objectives: 'Develop rigorous mathematical reasoning skills essential for computer science. Students will master proof techniques, discrete mathematics, graph theory, and probability — all applied to computing problems.',
    weeks: [
      { range: 'Weeks 1–2', topic: 'Proofs — direct proof, proof by contradiction, induction' },
      { range: 'Weeks 3–4', topic: 'Number theory — divisibility, modular arithmetic, RSA encryption' },
      { range: 'Weeks 5–6', topic: 'Graph theory — paths, connectivity, trees, coloring' },
      { range: 'Weeks 7–8', topic: 'Relations — equivalence relations, partial orders, scheduling' },
      { range: 'Weeks 9–10', topic: 'Counting — bijections, pigeonhole principle, combinations' },
      { range: 'Weeks 11–12', topic: 'Probability — sample spaces, conditional probability, Bayes theorem' },
      { range: 'Weeks 13–14', topic: 'Random variables, expectation, variance, and distributions' },
    ],
    assignments: [
      'Problem Set 1: Proofs and Logic',
      'Problem Set 2: Number Theory',
      'Problem Set 3: Graph Theory',
      'Problem Set 4: Counting',
      'Midterm Exam',
      'Problem Set 5: Probability',
      'Problem Set 6: Random Variables',
      'Final Exam',
    ],
  },
}

const DEFAULT_SYLLABUS = {
  textbook: 'Course materials available through the university library and course website',
  objectives: 'This course provides a comprehensive introduction to the subject, developing both theoretical understanding and practical skills. Students will engage with foundational concepts, apply them to real-world problems, and build toward advanced topics in the field.',
  weeks: [
    { range: 'Weeks 1–2', topic: 'Introduction and foundational concepts' },
    { range: 'Weeks 3–4', topic: 'Core theory and analytical frameworks' },
    { range: 'Weeks 5–6', topic: 'Applied methods and problem-solving techniques' },
    { range: 'Weeks 7–8', topic: 'Intermediate topics and case studies' },
    { range: 'Weeks 9–10', topic: 'Advanced applications and current research' },
    { range: 'Weeks 11–12', topic: 'Integration of concepts and cross-domain analysis' },
    { range: 'Weeks 13–14', topic: 'Capstone topics and final project preparation' },
  ],
  assignments: [
    'Problem Set 1: Foundational exercises',
    'Problem Set 2: Applied analysis',
    'Midterm Exam',
    'Problem Set 3: Advanced topics',
    'Final Project or Exam',
  ],
}

const DEMO_COURSE_PLANS: Record<string, CourseModule[]> = {
  '6.001': [
    {
      weekRange: 'Weeks 1–2',
      title: 'Building Abstractions with Procedures',
      theory: `Programming begins with the idea of combining simple operations into compound ones. In Scheme, the substitution model lets us evaluate expressions by replacing formal parameters with argument values. Recursive procedures define computations by reducing problems to smaller versions of themselves — for example, computing factorial(5) reduces to 5 × factorial(4), and so on down to the base case.\n\nThe distinction between recursive processes and iterative processes is subtle but important. A recursive process grows and contracts — it builds up a chain of deferred operations before executing them. An iterative process, by contrast, carries all its state in explicit variables and can be run in constant space, even when expressed as a recursive procedure.\n\nMastering this distinction is foundational. When you write a tail-recursive procedure, you're not just changing syntax — you're changing the shape of the computation itself. The interpreter can then run it as efficiently as a loop.`,
      questions: [
        {
          question: 'What does the substitution model describe?',
          options: [
            'How formal parameters are replaced by argument values during evaluation',
            'How memory is allocated for each function call',
            'How loops are converted into recursion',
            'How the interpreter checks types at runtime',
          ],
          correct: 0,
        },
        {
          question: 'Which characteristic distinguishes an iterative process from a recursive process?',
          options: [
            'Iterative processes must use loops rather than function calls',
            'Iterative processes carry all state in explicit variables and run in constant space',
            'Iterative processes always run faster than recursive ones',
            'Iterative processes cannot be expressed as recursive procedures',
          ],
          correct: 1,
        },
        {
          question: 'What is a tail-recursive procedure?',
          options: [
            'A procedure that always returns 0 as its base case',
            'A procedure that calls itself more than once per invocation',
            'A procedure whose recursive call is the last operation, allowing constant-space execution',
            'A procedure that avoids recursion entirely',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 3–4',
      title: 'Higher-Order Functions, Lambda, and Closures',
      theory: `Higher-order functions treat procedures as first-class values — they can be passed as arguments, returned as results, and stored in data structures. This elevates abstraction to a new level: instead of writing a separate function for each numeric operation, you can write a single function that accepts the operation as a parameter.\n\nLambda expressions create anonymous procedures on the spot. Writing (lambda (x) (* x x)) produces a squaring function without naming it. This is useful when you need a short-lived procedure as an argument to map, filter, or fold.\n\nClosures are the mechanism that makes higher-order functions powerful. When a procedure is created inside another procedure, it captures the surrounding environment — the bindings visible at the time of its creation. This allows functions to carry private state, enabling patterns like generators and memoization without explicit mutable variables.`,
      questions: [
        {
          question: 'What makes a function "higher-order"?',
          options: [
            'It performs more arithmetic operations than a regular function',
            'It takes other functions as arguments or returns functions as results',
            'It is defined at the top level of a program',
            'It is compiled rather than interpreted',
          ],
          correct: 1,
        },
        {
          question: 'What does a closure capture?',
          options: [
            'Only the arguments passed to the enclosing function',
            'The entire source code of the program',
            'The environment (variable bindings) present at the time the closure is created',
            'A copy of all global variables',
          ],
          correct: 2,
        },
        {
          question: 'Which expression creates an anonymous squaring function in Scheme?',
          options: [
            '(define square (x) (* x x))',
            '(lambda (x) (* x x))',
            '(fun x -> x * x)',
            '(anon (x) (multiply x x))',
          ],
          correct: 1,
        },
      ],
    },
    {
      weekRange: 'Weeks 5–6',
      title: 'Building Abstractions with Data — Pairs, Lists, Trees',
      theory: `Data abstraction separates how data is used from how it is represented. A rational number can be represented as a pair of integers, but users of the rational-number package should not need to know this — they interact only through the constructors and selectors (make-rat, numer, denom). This principle of abstraction barriers is central to managing complexity.\n\nPairs are the fundamental compound data structure in Scheme. The operations cons, car, and cdr combine and decompose pairs. Lists are built from nested pairs: (list 1 2 3) is shorthand for (cons 1 (cons 2 (cons 3 '()))). Recursive list procedures mirror the recursive structure of lists — process the first element, recurse on the rest.\n\nTrees are lists whose elements may themselves be lists. Many list procedures generalize to trees: count-leaves traverses a tree recursively, branching when it encounters a sublist. Understanding how to process hierarchical data structures by structural recursion is a skill that transfers to virtually every programming language.`,
      questions: [
        {
          question: 'What is the purpose of data abstraction barriers?',
          options: [
            'To make code run faster by hiding implementation details from the CPU',
            'To separate how data is used from how it is internally represented',
            'To prevent other programmers from reading your code',
            'To enforce strict type checking at compile time',
          ],
          correct: 1,
        },
        {
          question: "What does (cons 1 (cons 2 (cons 3 '()))) produce?",
          options: [
            'The number 123',
            'A pair whose car is 1 and cdr is 2',
            'The list (1 2 3)',
            'An error because cons takes only two arguments',
          ],
          correct: 2,
        },
        {
          question: 'How does a tree differ from a flat list in Scheme?',
          options: [
            'A tree uses a different data type than a list',
            'A tree is a list whose elements may themselves be lists',
            'A tree is always sorted, while a list is unsorted',
            'A tree stores only numbers, while a list stores any values',
          ],
          correct: 1,
        },
      ],
    },
    {
      weekRange: 'Weeks 7–8',
      title: 'Symbolic Data, Quotation, and Metacircular Evaluation',
      theory: `Symbolic computation lets programs manipulate symbols as data, not just as variable names. The quote special form (or the shorthand 'symbol) tells the interpreter to treat its argument as a literal symbol rather than evaluating it. This makes it possible to write programs that reason about expressions — such as a symbolic differentiator that knows d/dx(x²) = 2x.\n\nThe metacircular evaluator implements Scheme in Scheme itself. It clarifies the evaluation model by making it explicit: eval dispatches on expression type, apply handles procedure application. Understanding this interpreter deepens your mental model of every language you'll ever use — the cycle of eval and apply is universal.\n\nEnvironments are the data structures the evaluator uses to track variable bindings. Each frame extends an enclosing environment, forming a chain. Variable lookup walks this chain until it finds a binding or reaches the global environment. This mechanism is exactly what gives closures their behavior.`,
      questions: [
        {
          question: 'What does the quote special form do?',
          options: [
            'Evaluates its argument twice',
            'Suppresses evaluation, treating the argument as literal data',
            'Converts a number to a string',
            'Defines a new variable in the current environment',
          ],
          correct: 1,
        },
        {
          question: 'In the metacircular evaluator, what is the role of apply?',
          options: [
            'It parses source code into an abstract syntax tree',
            'It handles procedure application — binding arguments to parameters and evaluating the body',
            'It reads expressions from a file',
            'It converts tail calls into loops',
          ],
          correct: 1,
        },
        {
          question: 'How does the evaluator look up the value of a variable?',
          options: [
            'It scans all frames globally without any order',
            'It always looks in the global environment first',
            'It walks the environment chain from the current frame outward until it finds a binding',
            'It raises an error and asks the user to provide the value',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 9–10',
      title: 'Modularity, Objects, and State',
      theory: `Introducing assignment (set!) into a language fundamentally changes its character. Without mutation, the same expression always returns the same value — the substitution model holds. With mutation, a procedure may return different results on successive calls, because internal state has changed. This is the foundation of object-oriented programming.\n\nObjects encapsulate state within procedures. A bank account object closes over a balance variable; deposit and withdraw modify it. External code interacts only through the account's message-passing interface, not by reaching into its internals. This is encapsulation.\n\nThe price of state is complexity. The substitution model breaks down — you must now reason about when operations occur and what order matters. Concurrency, race conditions, and the need for synchronization all follow from shared mutable state. Appreciating this cost helps you choose when assignment is worth it and when a functional style is cleaner.`,
      questions: [
        {
          question: 'Why does introducing assignment break the substitution model?',
          options: [
            'Assignment changes the syntax of expressions',
            'The same expression may return different values on successive calls due to changed internal state',
            'Assignment requires a new type of environment frame',
            'The substitution model never worked — assignment just exposes the flaw',
          ],
          correct: 1,
        },
        {
          question: 'What does encapsulation mean in the context of objects?',
          options: [
            'Storing all variables in a global table',
            'Hiding internal state so external code interacts only through a defined interface',
            'Preventing any modification of data after creation',
            'Converting procedures to data at compile time',
          ],
          correct: 1,
        },
        {
          question: 'What is a key risk introduced by shared mutable state?',
          options: [
            'Programs become too short to understand',
            'The language can no longer define recursive procedures',
            'Race conditions arise when multiple processes modify the same state concurrently',
            'Higher-order functions stop working correctly',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 11–12',
      title: 'Streams and Lazy Evaluation',
      theory: `Streams are lazy lists — sequences whose elements are computed only when needed. The key operation is delay, which wraps a computation in a thunk (a zero-argument lambda), and force, which evaluates the thunk. The stream's tail is a promise that is forced only when accessed, not when the stream is constructed.\n\nThis laziness enables infinite sequences. You can define (integers-from n) as a stream of all integers starting at n — it never terminates, but any finite prefix can be computed in finite time. Operations like stream-filter and stream-map work over potentially infinite streams, producing new lazy streams.\n\nStreams blur the distinction between data and computation. A stream of Fibonacci numbers looks like a data structure, but it is really a program that generates values on demand. This pattern reappears in many forms: generators in Python, lazy sequences in Clojure, async iterables in JavaScript.`,
      questions: [
        {
          question: 'What is a "thunk" in the context of lazy evaluation?',
          options: [
            'A special kind of recursive procedure',
            'A zero-argument lambda that wraps a deferred computation',
            'A data structure for storing key-value pairs',
            'A tail-recursive loop construct',
          ],
          correct: 1,
        },
        {
          question: 'How can a stream represent an infinite sequence?',
          options: [
            'By pre-computing all elements at startup and storing them in memory',
            'By producing only a finite prefix and discarding the rest',
            'By computing each element on demand via lazy evaluation, so only accessed elements are ever computed',
            'By using a special infinity data type built into the language',
          ],
          correct: 2,
        },
        {
          question: 'Which real-world construct most directly corresponds to Scheme streams?',
          options: [
            'Hash tables in Python',
            'Static arrays in C',
            'Generator functions in Python or async iterables in JavaScript',
            'Integer literals in any language',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 13–14',
      title: 'Metalinguistic Abstraction — Interpreters and Compilation',
      theory: `The ultimate form of abstraction is inventing a new language tailored to a problem domain. A language's evaluator defines its semantics — change the evaluator and you change the language. The metacircular evaluator from weeks 7–8 can be extended: add non-deterministic evaluation (amb), lazy semantics, or logic programming, each by modifying eval and apply.\n\nCompilation translates high-level source code to low-level target code. A simple compiler for Scheme to register-machine instructions works by analyzing expressions at compile time and emitting code that performs the same computation without the overhead of interpretation at runtime. Understanding compilation clarifies what the interpreter was doing implicitly — allocation, environment lookup, argument passing — by making each step explicit.\n\nThis capstone topic ties the course together. You have seen that programs are data, that evaluators are programs, and that by building interpreters and compilers you can create any language you need. This is the power of Lisp, and the deepest lesson of 6.001.`,
      questions: [
        {
          question: 'What does modifying an evaluator achieve?',
          options: [
            'It only changes how errors are displayed',
            'It changes the semantics of the language being interpreted',
            'It speeds up parsing but not evaluation',
            'It modifies the underlying hardware instructions',
          ],
          correct: 1,
        },
        {
          question: 'What is the primary advantage of compilation over interpretation?',
          options: [
            'Compiled code is easier to read than interpreted code',
            'Compilation removes the need for variables',
            'Compilation performs analysis at compile time and eliminates interpretation overhead at runtime',
            'Compiled programs cannot have bugs',
          ],
          correct: 2,
        },
        {
          question: 'Which insight best captures the theme of metalinguistic abstraction?',
          options: [
            'Every program should be rewritten in assembly for maximum performance',
            'Programs are data, evaluators are programs, and you can build any language you need',
            'Only one programming language is necessary for all problems',
            'Recursion should always be replaced by iteration',
          ],
          correct: 1,
        },
      ],
    },
  ],
}

const GENERIC_MODULE_FALLBACK = (weekRange: string, topic: string): CourseModule => ({
  weekRange,
  title: topic.split('—')[0].split('–')[0].trim(),
  theory: `This module covers the foundational concepts of ${topic.toLowerCase()}. Understanding these ideas is essential for building a solid grasp of the subject. You will explore the theoretical underpinnings and see how they connect to practical applications in the field.\n\nAs you work through this material, focus on understanding the underlying principles rather than memorising surface-level details. The connections between concepts will become clearer as you progress through the course and revisit earlier ideas from new angles.\n\nBy the end of this module you should be able to explain the core concepts in your own words, apply them to straightforward problems, and identify where they appear in broader contexts.`,
  questions: [
    {
      question: `What is the primary goal when studying ${topic.split('—')[0].trim().toLowerCase()}?`,
      options: [
        'To understand the underlying principles and how they connect to the broader subject',
        'To memorise definitions without applying them',
        'To skip foundational material and jump to advanced topics',
        'To focus only on passing exams without deeper understanding',
      ],
      correct: 0,
    },
    {
      question: 'Which learning strategy is most effective for mastering new theoretical concepts?',
      options: [
        'Reading the material once quickly and moving on',
        'Avoiding practice problems until the final exam',
        'Connecting new ideas to prior knowledge and working through examples actively',
        'Focusing only on memorising formulas',
      ],
      correct: 2,
    },
    {
      question: 'What does mastery of a concept typically require?',
      options: [
        'A single reading of the textbook chapter',
        'No practice — intuition develops automatically',
        'Active engagement, spaced practice, and the ability to apply ideas to new problems',
        'Avoiding difficult problems until they become easy on their own',
      ],
      correct: 2,
    },
  ],
})

export function getDemoCoursePlan(courseCode: string, weeks: WeekEntry[]): CourseModule[] {
  const hardcoded = DEMO_COURSE_PLANS[courseCode]
  if (hardcoded) return hardcoded
  return weeks.map((w) => GENERIC_MODULE_FALLBACK(w.range, w.topic))
}

function getSubjectKey(subject: string): string {
  const s = subject.toLowerCase()
  if (s.includes('econ')) return 'economics'
  if (s.includes('psych')) return 'psychology'
  return 'default'
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function runDemoPipeline(subject: string, onStep: StepCallback): Promise<DashboardResult> {
  const key = getSubjectKey(subject)
  const data = DEMO_DATA[key] ?? DEMO_DATA.default

  onStep({ step: 1, status: 'in_progress', message: `Searching for top ${subject} programs...` })
  await sleep(1200)
  onStep({ step: 1, status: 'complete', message: `Found MIT, Stanford, Harvard, Caltech, Carnegie Mellon` })

  onStep({ step: 2, status: 'in_progress', message: 'Checking public curricula...' })
  await sleep(1000)
  onStep({ step: 2, status: 'complete', message: `Public curricula found for: MIT, Harvard, Stanford` })

  onStep({ step: 3, status: 'in_progress', message: 'Selecting best school...' })
  await sleep(800)
  onStep({ step: 3, status: 'complete', message: `Selected ${data.school.name} — ${data.school.degree}` })

  onStep({ step: 4, status: 'in_progress', message: 'Generating course dashboard...' })
  await sleep(1000)
  const total = data.categories.reduce((sum: number, cat) => sum + cat.courses.length, 0)
  onStep({ step: 4, status: 'complete', message: `Generated ${total} courses across ${data.categories.length} categories` })

  return data
}

export function getDemoSyllabus(courseCode: string) {
  return DEMO_SYLLABUSES[courseCode] ?? DEFAULT_SYLLABUS
}

const DEMO_CANDIDATES: SchoolCandidate[] = [
  { name: 'Massachusetts Institute of Technology' },
  { name: 'Harvard University' },
  { name: 'Stanford University' },
]

export async function runDemoPhase1(subject: string, onStep: StepCallback): Promise<SchoolCandidate[]> {
  onStep({ step: 1, status: 'in_progress', message: `Searching for top ${subject} programs...` })
  await sleep(1200)
  onStep({ step: 1, status: 'complete', message: 'Found MIT, Stanford, Harvard, Caltech, Carnegie Mellon' })

  onStep({ step: 2, status: 'in_progress', message: 'Checking public curricula...' })
  await sleep(1000)
  onStep({ step: 2, status: 'complete', message: 'Public curricula found for: MIT, Harvard, Stanford' })

  return DEMO_CANDIDATES
}

export async function runDemoPhase2(subject: string, schoolName: string, onStep: StepCallback): Promise<DashboardResult> {
  const key = getSubjectKey(subject)
  const data = DEMO_DATA[key] ?? DEMO_DATA.default

  onStep({ step: 3, status: 'in_progress', message: 'Loading school curriculum...' })
  await sleep(800)
  onStep({ step: 3, status: 'complete', message: `Loaded ${schoolName}` })

  onStep({ step: 4, status: 'in_progress', message: 'Generating course dashboard...' })
  await sleep(1000)
  const total = data.categories.reduce((sum: number, cat) => sum + cat.courses.length, 0)
  onStep({ step: 4, status: 'complete', message: `Generated ${total} courses across ${data.categories.length} categories` })

  return data
}
