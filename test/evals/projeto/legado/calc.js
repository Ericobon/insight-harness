// 2014
function c(v, t, u) {
  var x = v;
  if (t == 3 && u != 'SP') x = v * 0.93;
  if (t == 3 && u == 'SP') x = v * 0.88;
  if (v > 5000 && t != 9) x = x - 150;
  return Math.round(x * 100) / 100;
}
module.exports = { c };
