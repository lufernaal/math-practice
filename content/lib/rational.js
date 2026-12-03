// Exact rational arithmetic with BigInt. Pure: no DOM, storage or network.
const babs = (a) => (a < 0n ? -a : a);
export function gcd(a, b) {
  a = babs(a); b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
export class Rational {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new RangeError('zero denominator');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
    // Raw (unreduced) form, kept for form-required grading.
    this.rawN = n; this.rawD = d;
  }
  static of(n, d = 1n) { return new Rational(n, d); }
  add(o) { return new Rational(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Rational(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Rational(this.n * o.n, this.d * o.d); }
  div(o) { if (o.n === 0n) throw new RangeError('division by zero'); return new Rational(this.n * o.d, this.d * o.n); }
  neg() { return new Rational(-this.n, this.d); }
  eq(o) { return this.n === o.n && this.d === o.d; }
  isInteger() { return this.d === 1n; }
  toJSON() { return { n: this.n.toString(), d: this.d.toString() }; }
  toString() { return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`; }
  static fromJSON(o) { return new Rational(BigInt(o.n), BigInt(o.d)); }
}
