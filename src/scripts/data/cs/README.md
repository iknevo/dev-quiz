# CS fundamentals track

Track `cs` · "CS fundamentals" · icon `lightbulb` · color `sw-4` · "Data structures, algorithms and Big-O, OOP and design patterns."

**Pins:** language-agnostic. Code is in `python` or `ts` and short enough to trace by hand. State complexities for the usual implementation (for example "a hash table with a good hash function", "average case"), and say whether a figure is average, worst or amortized.

## Sources

| Source                                                                                                                                          | License      | Use                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------- |
| [jwasham/coding-interview-university](https://github.com/jwasham/coding-interview-university)                                                   | CC BY-SA 4.0 | Topic outline                      |
| [Wikipedia](https://en.wikipedia.org) (algorithm and data structure articles)                                                                   | CC BY-SA 4.0 | Facts and references (own wording) |
| [docs.python.org](https://docs.python.org/3/) (complexity notes, `heapq`, `bisect`, `collections`)                                              | PSF          | Facts and references               |
| [MDN](https://developer.mozilla.org) (JS `Map`, `Set`, `Array.prototype.sort`)                                                                  | CC BY-SA 2.5 | Facts and references               |
| [mahmoodhamdi/Flutter-Developer-Interview-Questions](https://github.com/mahmoodhamdi/Flutter-Developer-Interview-Questions) (`OOP/` and `DSA/`) | MIT          | Adapt                              |

**Reference hosts:** `en.wikipedia.org`, `docs.python.org`, `developer.mozilla.org`, `wiki.python.org`, `typescriptlang.org`, `martinfowler.com`.

**Code:** `python` and `ts`.

## Categories

### Data structures (`data-structures`) · icon `grid` · color `sw-4`

"Arrays, linked lists, stacks and queues, hash tables, trees, heaps, graphs and tries."

- `arrays` (5): random access, dynamic arrays and amortized appends, inserting in the middle, cache locality.
- `linked-lists` (4): singly vs. doubly linked, when they beat arrays (and when they don't), cycle detection.
- `stacks-queues` (5): LIFO vs. FIFO, deques, using a stack for parentheses or undo, a queue for BFS.
- `hash-tables` (7): hashing, collisions (chaining vs. open addressing), load factor and resizing, worst case, hashable keys.
- `trees` (7): binary trees, BSTs and their degenerate case, balanced trees (AVL, red-black) in concept, traversals (pre, in, post, level order).
- `heaps` (4): binary heaps, priority queues, heapify in O(n), top-k with a heap.
- `graphs` (5): adjacency list vs. matrix, directed vs. undirected, weighted, DAGs.
- `tries-sets` (3): tries for prefixes, sets, union-find (concept).

### Algorithms & Big-O (`algorithms`) · icon `lightbulb` · color `sw-3`

"Complexity analysis, searching, sorting, recursion, graph traversal, dynamic programming and greedy."

- `big-o` (8): O, Θ and Ω, dropping constants, reading complexity off loops (nested, halving), space complexity, amortized cost.
- `searching` (4): linear vs. binary search, preconditions, off-by-one traps.
- `sorting` (7): merge sort vs. quicksort vs. heap sort, stability, in-place, the O(n log n) comparison lower bound, counting sort.
- `recursion` (5): base cases, the call stack and stack overflow, memoization, tail calls.
- `graph-traversal` (6): BFS vs. DFS, shortest paths in unweighted graphs, Dijkstra (no negative weights), topological sort.
- `dynamic-programming` (5): overlapping subproblems, optimal substructure, top-down vs. bottom-up, classic examples.
- `techniques` (5): two pointers, sliding window, greedy (and when it fails), divide and conquer, backtracking.

### OOP & design patterns (`oop-patterns`) · icon `box` · color `sw-1`

"Encapsulation, inheritance and composition, polymorphism, SOLID and the classic design patterns."

- `pillars` (5): encapsulation, abstraction, inheritance, polymorphism, and what each buys you.
- `composition` (4): composition over inheritance, the fragile base class, interfaces.
- `solid` (10): each SOLID principle with a code smell that breaks it (two questions per principle).
- `creational` (5): factory method, abstract factory, builder, singleton (and why it's often a smell).
- `structural` (6): adapter, decorator, facade, proxy, composite.
- `behavioral` (7): strategy, observer, command, state, template method, iterator.
- `principles` (3): DRY, KISS, YAGNI, coupling and cohesion, dependency injection.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against Wikipedia, the Python docs, MDN and Martin Fowler's articles, and are all original: no question bank was adapted. A separate agent then fact-checked each file: it ran every snippet (Python 3.12 and 3.14, Node.js 24, TypeScript in strict mode), confirmed every complexity by counting operations as the input grew, and built a counterexample for every "this fails" claim (Dijkstra with a negative edge, greedy change, quicksort on sorted input). A maintainer reviewed a sample. Wikipedia is CC BY-SA, so it supplied facts only.
