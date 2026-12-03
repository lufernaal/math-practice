"""Source of truth for curriculum/skills.csv (placement map v1). Run: python3 tools/build_map.py
Each row: id, name, strand, level (search order inside the strand, NOT a gate), prerequisites, type, response kind, objective."""
import csv, sys, os
F,P,C='fluency','procedural','conceptual'
N=[]  # (id, name, strand, prereqs, type, kind, objective)
def s(strand, rows):
    for lvl,(i,name,pre,typ,obj,*k) in enumerate(rows,1):
        N.append(dict(node_id=i,name=name,strand=strand,level=lvl,prerequisites=';'.join(pre),type=typ,response_kind=(k[0] if k else 'math'),objective=obj))
s('notation',[
 ('NOT-ARITH-SYM','Meaning of + − × ÷ =',[],C,'Translate between ÷ and a fraction bar, and between repeated addition and ×; notation only, no calculation'),
 ('NOT-INEQ','Inequality symbols',['NOT-ARITH-SYM'],C,'Decide the true symbol (<, >, =) between two numbers or write a statement using ≤ / ≥'),
 ('NOT-FRAC-POW','Fraction bar and exponent notation',['NOT-ARITH-SYM'],C,'Write repeated multiplication as a power and a fraction bar as ÷; notation only, no calculation'),
 ('NOT-VARIABLE','Letters as numbers; implicit multiplication',['NOT-FRAC-POW'],C,'Write products of numbers and letters in standard algebra notation (implicit multiplication, exponents)'),
 ('NOT-FUNC','Function notation f(x)',['NOT-VARIABLE'],C,'Identify the input and the output in a statement f(a) = b'),
 ('NOT-SET','Set and interval notation',['NOT-INEQ'],C,'Count or list elements of A∪B, A∩B; translate an interval to an inequality'),
 ('NOT-SIGMA','Summation notation',['NOT-VARIABLE'],C,'Read Σ notation: number of terms and first term, without summing'),
 ('NOT-CALC','Limit / derivative / integral notation',['NOT-FUNC'],C,'Read lim, d/dx, ∫ and state what quantity is asked for','text'),
])
s('number',[
 ('NUM-PLACE','Place value',[],C,'Give the value of a digit or compose a number from place values'),
 ('NUM-COMPARE','Compare and order whole numbers',['NUM-PLACE'],C,'Order whole numbers; give the largest or smallest'),
 ('NUM-ROUND','Rounding',['NUM-PLACE'],P,'Round to a given place'),
 ('NUM-NEG-ORDER','Negative numbers on the line',['NUM-COMPARE'],C,'Order integers including negatives'),
 ('NUM-DEC-COMPARE','Compare decimals',['NUM-PLACE'],C,'Order decimals with different lengths (0.5 vs 0.45)'),
 ('NUM-ESTIMATE','Estimation',['NUM-ROUND','ARI-MUL-FACTS'],C,'Estimate a product or quotient to the nearest power of ten'),
 ('NUM-SCI','Scientific notation',['NUM-PLACE','POW-INT-EXP'],P,'Convert between standard form and a×10^n'),
])
s('arithmetic',[
 ('ARI-ADD-1D','Single-digit addition facts',[],F,'Recall sums of single-digit numbers'),
 ('ARI-SUB-1D','Subtraction facts',['ARI-ADD-1D'],F,'Recall differences within 20'),
 ('ARI-MUL-FACTS','Multiplication facts',['ARI-ADD-1D'],F,'Recall products up to 10×10'),
 ('ARI-DIV-FACTS','Division facts',['ARI-MUL-FACTS'],F,'Recall exact quotients from the multiplication table'),
 ('ARI-ADD-MULTI','Multi-digit addition',['ARI-ADD-1D','NUM-PLACE'],P,'Add multi-digit whole numbers with carrying'),
 ('ARI-SUB-MULTI','Multi-digit subtraction',['ARI-SUB-1D','NUM-PLACE'],P,'Subtract multi-digit whole numbers with borrowing'),
 ('ARI-MUL-MULTI','Multi-digit multiplication',['ARI-MUL-FACTS','ARI-ADD-MULTI'],P,'Multiply a multi-digit number by a one- or two-digit number'),
 ('ARI-DIV-LONG','Long division',['ARI-DIV-FACTS','ARI-SUB-MULTI'],P,'Divide with a remainder or exact multi-digit quotient'),
 ('ARI-ORDER-OPS','Order of operations',['ARI-MUL-FACTS','NOT-ARITH-SYM'],P,'Evaluate expressions with brackets, ×/÷ and +/−'),
 ('ARI-FACTORS','Factors, primes, GCD and LCM',['ARI-DIV-FACTS'],P,'Find GCD or LCM of two numbers'),
])
s('integers',[
 ('INT-ADD-SUB','Add and subtract integers',['NUM-NEG-ORDER','ARI-ADD-1D'],P,'Add and subtract signed integers'),
 ('INT-MUL-DIV','Multiply and divide integers',['INT-ADD-SUB','ARI-MUL-FACTS'],P,'Multiply and divide signed integers'),
 ('INT-ORDER-OPS','Order of operations with negatives',['INT-MUL-DIV','ARI-ORDER-OPS'],P,'Evaluate mixed-sign expressions, including (−a)² vs −a²'),
 ('INT-ABS','Absolute value',['INT-ADD-SUB'],P,'Evaluate expressions with |·|'),
])
s('rational',[
 ('FRA-MEANING','Fraction as a number',['NUM-PLACE','ARI-DIV-FACTS'],C,'Give a fraction of a quantity (3/4 of 20)'),
 ('FRA-EQUIV','Equivalent fractions',['FRA-MEANING','ARI-MUL-FACTS'],P,'Find a missing term in equivalent fractions'),
 ('FRA-SIMPLIFY','Write a fraction in lowest terms',['FRA-EQUIV','ARI-DIV-FACTS'],P,'Reduce a fraction to lowest terms'),
 ('FRA-COMPARE','Compare fractions',['FRA-EQUIV'],C,'Give the larger of two fractions'),
 ('FRA-ADD-LIKE','Add fractions with like denominators',['FRA-MEANING'],P,'Add/subtract fractions with the same denominator'),
 ('FRA-ADD-UNLIKE','Add fractions with unlike denominators',['FRA-EQUIV','FRA-ADD-LIKE','ARI-MUL-FACTS'],P,'Add proper fractions with different denominators'),
 ('FRA-MUL','Multiply fractions',['FRA-MEANING','ARI-MUL-FACTS'],P,'Multiply fractions'),
 ('FRA-DIV','Divide fractions',['FRA-MUL'],P,'Divide fractions'),
 ('FRA-MIXED','Mixed numbers',['FRA-ADD-LIKE','ARI-DIV-FACTS'],P,'Convert between mixed numbers and improper fractions; add mixed numbers'),
 ('DEC-ADD-SUB','Add and subtract decimals',['NUM-DEC-COMPARE','ARI-ADD-MULTI'],P,'Add/subtract decimals with different lengths'),
 ('DEC-MUL-DIV','Multiply and divide decimals',['DEC-ADD-SUB','ARI-MUL-MULTI'],P,'Multiply/divide decimals, including by powers of ten'),
 ('DEC-FRAC-CONVERT','Convert fractions and decimals',['FRA-SIMPLIFY','DEC-MUL-DIV'],P,'Write a decimal as a fraction in lowest terms and vice versa'),
 ('PCT-OF','Percent of a quantity',['DEC-FRAC-CONVERT'],P,'Find p% of a number'),
 ('PCT-CHANGE','Percent change',['PCT-OF'],P,'Find a value after a percent increase/decrease, or the percent change'),
 ('RAT-RATIO','Ratios',['FRA-EQUIV'],P,'Share a quantity in a given ratio'),
 ('RAT-PROPORTION','Proportions',['RAT-RATIO','ALG-LIN-1STEP'],P,'Solve a/b = x/d'),
])
s('powers',[
 ('POW-INT-EXP','Integer powers',['ARI-MUL-FACTS','NOT-FRAC-POW'],P,'Evaluate a^n for small positive n'),
 ('POW-RULES','Exponent laws',['POW-INT-EXP'],P,'Simplify a^m·a^n, a^m/a^n, (a^m)^n to a single power'),
 ('POW-ZERO-NEG','Zero and negative exponents',['POW-RULES','FRA-MEANING'],P,'Evaluate a^0 and a^(−n)'),
 ('POW-SQRT','Square roots',['POW-INT-EXP'],P,'Evaluate square roots of perfect squares'),
 ('POW-RADICAL','Simplify radicals',['POW-SQRT','ARI-FACTORS'],P,'Write √n as a√b'),
 ('POW-RATIONAL-EXP','Rational exponents',['POW-ZERO-NEG','POW-SQRT'],P,'Evaluate a^(p/q)'),
])
s('algebra',[
 ('ALG-EVAL','Evaluate expressions',['NOT-VARIABLE','INT-ORDER-OPS'],P,'Substitute values into an expression'),
 ('ALG-LIKE-TERMS','Combine like terms',['NOT-VARIABLE','INT-ADD-SUB'],P,'Simplify by collecting like terms'),
 ('ALG-DISTRIB','Distributive law',['ALG-LIKE-TERMS','INT-MUL-DIV'],P,'Expand a(bx+c) and simplify'),
 ('ALG-LIN-1STEP','One-step linear equations',['INT-ADD-SUB','INT-MUL-DIV','NOT-VARIABLE'],P,'Solve one-step linear equations'),
 ('ALG-LIN-2STEP','Two-step linear equations',['ALG-LIN-1STEP'],P,'Solve ax+b=c'),
 ('ALG-LIN-BOTH','Variables on both sides',['ALG-LIN-2STEP','ALG-DISTRIB'],P,'Solve linear equations with the variable on both sides or brackets'),
 ('ALG-LIN-INEQ','Linear inequalities',['ALG-LIN-2STEP','NOT-INEQ'],P,'Solve a linear inequality, including dividing by a negative'),
 ('ALG-LITERAL','Rearrange formulas',['ALG-LIN-2STEP'],P,'Make a stated variable the subject'),
 ('ALG-SYSTEM-2','Systems of two linear equations',['ALG-LIN-BOTH'],P,'Solve a 2×2 linear system'),
 ('ALG-POLY-MUL','Multiply polynomials',['ALG-DISTRIB','POW-RULES'],P,'Expand (ax+b)(cx+d)'),
 ('ALG-FACTOR-GCF','Factor out a common factor',['ALG-DISTRIB','ARI-FACTORS'],P,'Factor a common monomial'),
 ('ALG-FACTOR-TRI','Factor quadratics',['ALG-POLY-MUL'],P,'Factor x²+bx+c and simple ax²+bx+c'),
 ('ALG-QUAD-SOLVE','Solve quadratics by factoring',['ALG-FACTOR-TRI'],P,'Solve a quadratic by factoring; give all solutions'),
 ('ALG-QUAD-FORMULA','Quadratic formula',['ALG-QUAD-SOLVE','POW-RADICAL'],P,'Solve with the quadratic formula, exact form'),
 ('ALG-RATIONAL-EXPR','Rational expressions',['ALG-FACTOR-TRI','FRA-ADD-UNLIKE'],P,'Simplify or add rational expressions'),
 ('ALG-ABS-EQ','Absolute-value equations',['ALG-LIN-2STEP','INT-ABS'],P,'Solve |ax+b|=c'),
])
s('functions',[
 ('FUN-EVAL','Evaluate a function',['NOT-FUNC','ALG-EVAL'],P,'Evaluate f(a) for polynomial f'),
 ('FUN-TABLE-RULE','Rule from a table',['ALG-EVAL'],C,'Find a linear rule from a table of values'),
 ('FUN-SLOPE','Slope from two points',['FRA-SIMPLIFY','INT-ADD-SUB'],P,'Compute the slope through two points'),
 ('FUN-LINE-EQ','Equation of a line',['FUN-SLOPE','ALG-LIN-2STEP'],P,'Give y=mx+b through given points or with given slope'),
 ('FUN-COMPOSE','Composition',['FUN-EVAL'],P,'Evaluate f(g(a)) or give f∘g'),
 ('FUN-INVERSE','Inverse functions',['FUN-COMPOSE','ALG-LITERAL'],P,'Find f⁻¹ for a linear function'),
 ('FUN-DOMAIN','Domain',['FUN-EVAL','ALG-LIN-INEQ'],C,'State the domain of a rational or root function'),
 ('FUN-TRANSFORM','Transformations',['FUN-EVAL'],C,'Describe or apply a shift/stretch to a formula'),
 ('FUN-EXP','Exponential functions',['POW-ZERO-NEG','FUN-EVAL'],P,'Evaluate a·b^x; compound growth'),
 ('FUN-LOG-EVAL','Evaluate logarithms',['POW-ZERO-NEG','NOT-FUNC'],P,'Evaluate log_b(b^k)'),
 ('FUN-LOG-RULES','Logarithm laws',['FUN-LOG-EVAL','POW-RULES'],P,'Combine or expand logarithms'),
 ('FUN-EXP-EQ','Exponential equations',['FUN-LOG-RULES','ALG-LIN-2STEP'],P,'Solve b^(ax+c)=b^k or with logarithms'),
])
s('geometry',[
 ('GEO-RECT','Perimeter and area of rectangles',['ARI-MUL-FACTS'],P,'Perimeter and area of rectangles from side lengths'),
 ('GEO-ANGLES','Angle facts',['ARI-SUB-MULTI'],P,'Missing angle in a triangle, on a line or around a point'),
 ('GEO-TRI-AREA','Triangle area',['GEO-RECT','FRA-MUL'],P,'Area of a triangle from base and height'),
 ('GEO-CIRCLE','Circles',['DEC-MUL-DIV','POW-INT-EXP'],P,'Circumference and area in terms of π'),
 ('GEO-PYTHAG','Pythagorean theorem',['POW-SQRT'],P,'Missing side of a right triangle'),
 ('GEO-VOLUME','Volume',['GEO-RECT','GEO-CIRCLE'],P,'Volume of prisms and cylinders'),
 ('GEO-SIMILAR','Similarity',['RAT-PROPORTION'],P,'Missing length in similar figures'),
 ('GEO-DIST','Distance between points',['GEO-PYTHAG','INT-ADD-SUB'],P,'Distance between two coordinate points'),
 ('GEO-MIDPOINT','Midpoint',['FRA-MEANING','INT-ADD-SUB'],P,'Midpoint of a segment'),
 ('GEO-CIRCLE-EQ','Circle equation',['GEO-DIST','ALG-POLY-MUL'],C,'Centre and radius from (x−h)²+(y−k)²=r²'),
])
s('trigonometry',[
 ('TRG-RATIOS','Right-triangle ratios',['GEO-PYTHAG','FRA-SIMPLIFY'],P,'sin, cos, tan as side ratios'),
 ('TRG-SPECIAL','Special-angle values',['TRG-RATIOS','POW-RADICAL'],P,'Exact sin/cos/tan of 30°, 45°, 60°'),
 ('TRG-RADIAN','Radians',['GEO-CIRCLE','FRA-MUL'],P,'Convert degrees ↔ radians'),
 ('TRG-UNIT-CIRCLE','Unit circle',['TRG-SPECIAL','TRG-RADIAN'],P,'Exact values at standard angles in all quadrants'),
 ('TRG-IDENTITY','Pythagorean identity',['TRG-UNIT-CIRCLE'],P,'Use sin²+cos²=1 to find a missing value'),
 ('TRG-SOLVE','Trigonometric equations',['TRG-UNIT-CIRCLE','ALG-LIN-2STEP'],P,'Solutions of sin x = k on an interval'),
 ('TRG-LAWS','Law of sines and cosines',['TRG-RATIOS','ALG-LITERAL'],P,'Missing side with the law of cosines'),
])
s('statistics',[
 ('STA-MEAN-MEDIAN','Mean, median, mode',['ARI-DIV-LONG','NUM-COMPARE'],P,'Mean, median and mode of a small data set'),
 ('STA-RANGE','Range and spread',['STA-MEAN-MEDIAN'],P,'Range and interquartile range'),
 ('STA-PROB','Basic probability',['FRA-SIMPLIFY'],P,'Probability of an event with equally likely outcomes'),
 ('STA-PROB-COMP','Compound probability',['STA-PROB','FRA-MUL'],P,'Independent "and" / mutually exclusive "or" probabilities'),
 ('STA-COUNT','Counting principle',['ARI-MUL-MULTI'],P,'Number of outcomes by the multiplication principle'),
 ('STA-PERM-COMB','Permutations and combinations',['STA-COUNT','ARI-DIV-LONG'],P,'nPr and nCr'),
 ('STA-EXPECT','Expected value',['STA-PROB-COMP','DEC-MUL-DIV'],P,'Expected value of a discrete random variable'),
 ('STA-STDDEV','Standard deviation',['STA-MEAN-MEDIAN','POW-SQRT'],P,'Population standard deviation of a small data set'),
 ('STA-COND','Conditional probability',['STA-PROB-COMP'],P,'P(A|B) from a table or counts'),
])
s('advanced-hs',[
 ('SEQ-ARITH','Arithmetic sequences',['ALG-EVAL'],P,'n-th term of an arithmetic sequence'),
 ('SEQ-GEOM','Geometric sequences',['POW-INT-EXP','ALG-EVAL'],P,'n-th term of a geometric sequence'),
 ('SEQ-SUM','Series sums',['SEQ-ARITH','SEQ-GEOM','NOT-SIGMA'],P,'Sum of a finite arithmetic or geometric series'),
 ('CPX-ARITH','Complex arithmetic',['ALG-POLY-MUL'],P,'Add/multiply complex numbers, i²=−1'),
])
s('reasoning',[
 ('RSN-PATTERN','Generalize a pattern',['ALG-EVAL'],C,'Give the n-th term of a figurative/number pattern'),
 ('RSN-LOGIC','Truth of statements',['NOT-SET'],C,'Decide whether a quantified statement is true and give a counterexample if not','text'),
 ('RSN-COUNTEREX','Counterexamples',['RSN-LOGIC'],C,'Give a counterexample to a false general claim','text'),
 ('RSN-PROOF-READ','Find the flaw in an argument',['ALG-LIN-BOTH'],C,'Identify the invalid step in a short algebraic argument','text'),
])
s('calculus',[
 ('CAL-LIMIT','Limits (algebraic)',['ALG-FACTOR-TRI','NOT-CALC'],P,'Evaluate a limit by factoring/cancelling'),
 ('CAL-DERIV-POWER','Power-rule derivatives',['POW-RULES','NOT-CALC'],P,'Differentiate polynomials'),
 ('CAL-DERIV-RULES','Product and chain rules',['CAL-DERIV-POWER','FUN-COMPOSE'],P,'Differentiate products and compositions'),
 ('CAL-TANGENT','Tangent slope',['CAL-DERIV-POWER','FUN-LINE-EQ'],P,'Slope or equation of a tangent line'),
 ('CAL-ANTIDERIV','Antiderivatives',['CAL-DERIV-POWER'],P,'Antiderivative of a polynomial'),
 ('CAL-DEF-INT','Definite integrals',['CAL-ANTIDERIV','FRA-ADD-UNLIKE'],P,'Evaluate a definite integral of a polynomial'),
 ('CAL-GEOM-SERIES','Infinite geometric series',['SEQ-SUM','CAL-LIMIT'],P,'Sum of a convergent geometric series'),
 ('CAL-PARTIAL','Partial derivatives',['CAL-DERIV-POWER'],P,'First partial derivatives of a polynomial in two variables'),
])
s('linear-algebra',[
 ('LIN-VECTOR','Vector operations',['INT-MUL-DIV'],P,'Add and scale vectors'),
 ('LIN-DOT','Dot product',['LIN-VECTOR'],P,'Dot product of two vectors'),
 ('LIN-MAT-MUL','Matrix multiplication',['LIN-DOT'],P,'Product of 2×2 matrices'),
 ('LIN-DET','Determinant 2×2',['INT-MUL-DIV'],P,'Determinant of a 2×2 matrix'),
 ('LIN-INVERSE','Inverse 2×2',['LIN-DET','FRA-MUL'],P,'Inverse of a 2×2 matrix'),
 ('LIN-EIGEN','Eigenvalues 2×2',['LIN-DET','ALG-QUAD-SOLVE'],P,'Eigenvalues of a 2×2 matrix'),
])
s('discrete',[
 ('DIS-SETS','Set operations',['NOT-SET'],P,'Size of union/intersection/complement'),
 ('DIS-MOD','Modular arithmetic',['ARI-DIV-LONG'],P,'Evaluate a mod n; simple congruences'),
 ('DIS-INDUCTION','Read an induction proof',['RSN-PROOF-READ','SEQ-SUM'],C,'State the base case and inductive step of a given claim','text'),
 ('DIS-GRAPH','Graph basics',['ARI-ADD-MULTI'],P,'Edges from degrees (handshake lemma)'),
])
s('differential-equations',[
 ('ODE-SEPARABLE','Separable ODEs',['CAL-ANTIDERIV','FUN-LOG-RULES'],P,'Solve y\'=ky with an initial condition'),
])
ids={n['node_id'] for n in N}
bad=[(n['node_id'],p) for n in N for p in n['prerequisites'].split(';') if p and p not in ids]
if bad: sys.exit(f'unresolved prerequisites: {bad}')
if len(ids)!=len(N): sys.exit('duplicate ids')
graph={n['node_id']:[p for p in n['prerequisites'].split(';') if p] for n in N}
def _visit(n, stack):
    if n in stack: sys.exit('cycle: '+' > '.join(stack+[n]))
    for p in graph[n]: _visit(p, stack+[n])
for n in graph: _visit(n, [])
out=os.path.join(os.path.dirname(__file__),'..','curriculum','skills.csv')
with open(out,'w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['node_id','name','strand','level','prerequisites','type','response_kind','objective','mastery_rule','status'])
    w.writeheader()
    for n in N: w.writerow({**n,'mastery_rule':n['type']+'-default','status':'placement-v1'})
print(len(N),'nodes,',len({n['strand'] for n in N}),'strands')
