(function createCookieMath(globalScope) {
  const topicLessons = [
    {
      keys: ['что такое деление', 'как делить числа', 'правило деления'],
      answer: 'Деление показывает, сколько раз одно число содержится в другом: a : b = c означает, что c × b = a. На ноль делить нельзя.',
    },
    {
      keys: ['теорема пифагора', 'пифагор'],
      answer: 'Теорема Пифагора: в прямоугольном треугольнике c² = a² + b², где c — гипотенуза, а a и b — катеты.',
    },
    {
      keys: ['дробь', 'дроби'],
      answer: 'Дробь a/b показывает, сколько частей взято из b равных частей. При сложении дробей сначала приводят их к общему знаменателю.',
    },
    {
      keys: ['процент', 'проценты'],
      answer: 'Процент — это одна сотая часть. Чтобы найти p% от числа n, вычисли n × p / 100.',
    },
    {
      keys: ['квадратное уравнение', 'дискриминант'],
      answer: 'Для ax² + bx + c = 0 вычисляют D = b² − 4ac. При D > 0 есть два корня, при D = 0 — один, при D < 0 — два комплексных корня.',
    },
    {
      keys: ['производная'],
      answer: 'Производная показывает скорость изменения функции. Например, (xⁿ)′ = n·xⁿ⁻¹. Напиши: производная 3x^2 + 2x - 5.',
    },
    {
      keys: ['интеграл'],
      answer: 'Неопределённый интеграл — семейство первообразных. Например, ∫xⁿdx = xⁿ⁺¹/(n+1) + C при n ≠ −1. Напиши: интеграл 3x^2 + 2x.',
    },
    {
      keys: ['предел функции', 'что такое предел'],
      answer: 'Предел описывает значение, к которому приближается функция при приближении аргумента к заданной точке или бесконечности.',
    },
    {
      keys: ['матрица', 'матрицы'],
      answer: 'Матрица — прямоугольная таблица чисел. Матрицы складывают поэлементно, а при умножении строку первой матрицы умножают на столбец второй.',
    },
    {
      keys: ['вероятность'],
      answer: 'Для равновозможных исходов вероятность события равна числу благоприятных исходов, делённому на число всех исходов: P(A) = m/n.',
    },
    {
      keys: ['комплексные числа', 'комплексное число'],
      answer: 'Комплексное число имеет вид z = a + bi, где i² = −1. Число a — действительная часть, b — коэффициент мнимой части.',
    },
    {
      keys: ['дифференциальное уравнение'],
      answer: 'Дифференциальное уравнение связывает неизвестную функцию и её производные. Например, y′ = ky имеет решения y = Ce^(kx).',
    },
  ];

  function cleanNumber(value) {
    if (Math.abs(value) < 1e-12) return 0;
    return Number(value.toFixed(10));
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) return String(value);
    return String(cleanNumber(value)).replace('.', ',');
  }

  function tokenize(expression) {
    const source = expression
      .toLocaleLowerCase('ru-RU')
      .replace(/,/g, '.')
      .replace(/[×·∙]/g, '*')
      .replace(/[÷:]/g, '/')
      .replace(/[−–—]/g, '-')
      .replace(/π/g, 'pi');
    const values = [];
    let position = 0;

    while (position < source.length) {
      const rest = source.slice(position);
      const whitespace = rest.match(/^\s+/);
      if (whitespace) {
        position += whitespace[0].length;
        continue;
      }
      const number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if (number) {
        values.push({ type: 'number', value: Number(number[0]) });
        position += number[0].length;
        continue;
      }
      const name = rest.match(/^[a-zа-я]+/iu);
      if (name) {
        values.push({ type: 'name', value: name[0] });
        position += name[0].length;
        continue;
      }
      const symbol = rest[0];
      if ('+-*/^()!%'.includes(symbol)) {
        values.push({ type: symbol, value: symbol });
        position += 1;
        continue;
      }
      throw new Error(`непонятный символ «${symbol}»`);
    }
    values.push({ type: 'end' });
    return values;
  }

  function evaluateExpression(expression) {
    const values = tokenize(expression);
    let position = 0;
    const current = () => values[position];
    const take = (type) => {
      if (current().type !== type) throw new Error(`ожидалось «${type}»`);
      return values[position++];
    };

    function primary() {
      if (current().type === 'number') return take('number').value;
      if (current().type === '(') {
        take('(');
        const result = addition();
        take(')');
        return result;
      }
      if (current().type === 'name') {
        const name = take('name').value;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        const functions = {
          sqrt: Math.sqrt,
          корень: Math.sqrt,
          sin: Math.sin,
          cos: Math.cos,
          tan: Math.tan,
          tg: Math.tan,
          ln: Math.log,
          log: Math.log10,
          abs: Math.abs,
        };
        if (!functions[name]) throw new Error(`неизвестная функция «${name}»`);
        take('(');
        const argument = addition();
        take(')');
        return functions[name](argument);
      }
      throw new Error('ожидалось число или выражение в скобках');
    }

    function postfix() {
      let result = primary();
      while (current().type === '!' || current().type === '%') {
        if (current().type === '%') {
          take('%');
          result /= 100;
        } else {
          take('!');
          if (!Number.isInteger(result) || result < 0 || result > 170) {
            throw new Error('факториал определён здесь только для целых чисел от 0 до 170');
          }
          let factorial = 1;
          for (let number = 2; number <= result; number += 1) factorial *= number;
          result = factorial;
        }
      }
      return result;
    }

    function power() {
      let result = postfix();
      if (current().type === '^') {
        take('^');
        result **= unary();
      }
      return result;
    }

    function unary() {
      if (current().type === '+') {
        take('+');
        return unary();
      }
      if (current().type === '-') {
        take('-');
        return -unary();
      }
      return power();
    }

    function multiplication() {
      let result = unary();
      while (current().type === '*' || current().type === '/') {
        const operator = current().type;
        take(operator);
        const right = unary();
        if (operator === '/' && right === 0) throw new Error('на ноль делить нельзя');
        result = operator === '*' ? result * right : result / right;
      }
      return result;
    }

    function addition() {
      let result = multiplication();
      while (current().type === '+' || current().type === '-') {
        const operator = current().type;
        take(operator);
        const right = multiplication();
        result = operator === '+' ? result + right : result - right;
      }
      return result;
    }

    const result = addition();
    if (current().type !== 'end') throw new Error('лишняя часть выражения');
    if (Number.isNaN(result)) throw new Error('для этого выражения нет действительного результата');
    return result;
  }

  function parsePolynomial(expression) {
    const compact = expression.toLocaleLowerCase('ru-RU').replace(/\s+/g, '').replace(/,/g, '.');
    if (!compact || /[^0-9x+\-^*.]/.test(compact)) return null;
    const normalized = compact.replace(/\*/g, '').replace(/-/g, '+-').replace(/^\+/, '');
    const terms = normalized.split('+').filter(Boolean);
    const coefficients = new Map();

    for (const term of terms) {
      let match = term.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)?)x(?:\^(\d+))?$/);
      if (match) {
        let coefficient;
        if (match[1] === '' || match[1] === '+') coefficient = 1;
        else if (match[1] === '-') coefficient = -1;
        else coefficient = Number(match[1]);
        const degree = match[2] ? Number(match[2]) : 1;
        coefficients.set(degree, (coefficients.get(degree) || 0) + coefficient);
        continue;
      }
      match = term.match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/);
      if (!match) return null;
      coefficients.set(0, (coefficients.get(0) || 0) + Number(term));
    }
    return coefficients;
  }

  function combinePolynomials(left, right) {
    const result = new Map(left);
    for (const [degree, coefficient] of right) {
      result.set(degree, (result.get(degree) || 0) - coefficient);
    }
    return result;
  }

  function solveEquation(equation) {
    const parts = equation.split('=');
    if (parts.length !== 2) return null;
    const left = parsePolynomial(parts[0]);
    const right = parsePolynomial(parts[1]);
    if (!left || !right) return null;
    const polynomial = combinePolynomials(left, right);
    const a = polynomial.get(2) || 0;
    const b = polynomial.get(1) || 0;
    const c = polynomial.get(0) || 0;
    const higherDegree = [...polynomial.keys()].some((degree) => degree > 2 && polynomial.get(degree));
    if (higherDegree) return 'Пока я решаю автоматически уравнения только до второй степени.';

    if (a === 0 && b === 0) return c === 0 ? 'Уравнение верно при любом x.' : 'Уравнение не имеет решений.';
    if (a === 0) return `x = ${formatNumber(-c / b)}`;

    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) {
      const real = -b / (2 * a);
      const imaginary = Math.sqrt(-discriminant) / Math.abs(2 * a);
      return `D = ${formatNumber(discriminant)}. Комплексные корни: x₁ = ${formatNumber(real)} + ${formatNumber(imaginary)}i; x₂ = ${formatNumber(real)} − ${formatNumber(imaginary)}i.`;
    }
    if (discriminant === 0) return `D = 0. x = ${formatNumber(-b / (2 * a))}`;
    const root = Math.sqrt(discriminant);
    const first = (-b + root) / (2 * a);
    const second = (-b - root) / (2 * a);
    return `D = ${formatNumber(discriminant)}. x₁ = ${formatNumber(first)}; x₂ = ${formatNumber(second)}.`;
  }

  function formatPolynomial(coefficients, variable = 'x') {
    const terms = [...coefficients.entries()]
      .filter(([, coefficient]) => Math.abs(coefficient) > 1e-12)
      .sort((left, right) => right[0] - left[0]);
    if (terms.length === 0) return '0';

    return terms.map(([degree, coefficient], index) => {
      const negative = coefficient < 0;
      const absolute = Math.abs(coefficient);
      const sign = index === 0 ? (negative ? '−' : '') : (negative ? ' − ' : ' + ');
      const number = degree > 0 && absolute === 1 ? '' : formatNumber(absolute);
      const power = degree === 0 ? '' : degree === 1 ? variable : `${variable}^${degree}`;
      return `${sign}${number}${power}`;
    }).join('');
  }

  function derivative(expression) {
    const polynomial = parsePolynomial(expression);
    if (!polynomial) return null;
    const result = new Map();
    for (const [degree, coefficient] of polynomial) {
      if (degree > 0) result.set(degree - 1, degree * coefficient);
    }
    return formatPolynomial(result);
  }

  function integral(expression) {
    const polynomial = parsePolynomial(expression);
    if (!polynomial) return null;
    const result = new Map();
    for (const [degree, coefficient] of polynomial) {
      result.set(degree + 1, coefficient / (degree + 1));
    }
    return `${formatPolynomial(result)} + C`;
  }

  function solve(message) {
    const text = message.trim();
    const normalized = text.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim();
    const wantsExplanation = /^(?:как|объясни|покажи решение|подробно)|\b(?:почему|с решением)\b/u.test(normalized);
    const request = normalized
      .replace(/^(?:как\s+(?:решить|посчитать|вычислить)|объясни|покажи решение|подробно)\s*/u, '')
      .trim();

    const equalityMatch = request.match(/^(?:проверь|верно ли)\s+(.+?)\s*=\s*(.+)$/u);
    if (equalityMatch && !/[a-zа-я]/iu.test(equalityMatch[1] + equalityMatch[2])) {
      try {
        const left = evaluateExpression(equalityMatch[1]);
        const right = evaluateExpression(equalityMatch[2]);
        return Math.abs(left - right) < 1e-10
          ? `Да, равенство верное: обе части равны ${formatNumber(left)} 🍪`
          : `Нет. Левая часть равна ${formatNumber(left)}, а правая — ${formatNumber(right)} 🍪`;
      } catch (error) {
        return `Не получилось перепроверить равенство: ${error.message} 🍪`;
      }
    }

    const derivativeMatch = request.match(/^(?:найди\s+)?производн(?:ая|ую)\s+(?:от\s+)?(.+)$/);
    if (derivativeMatch) {
      const result = derivative(derivativeMatch[1]);
      return result
        ? wantsExplanation
          ? `Давай найдём производную 🍪\n${derivativeMatch[1]} → ${result}\nЯ применил правило: (x^n)′ = n·x^(n−1).\nОтвет: ${result}`
          : `Ответ: ${result} 🍪 Что-нибудь ещё?`
        : 'Хм, здесь нужна более продвинутая формула 🍪 Пока я автоматически беру производную только от многочлена, например: 3x^2 + 2x − 5.';
    }

    const integralMatch = request.match(/^(?:найди\s+)?интеграл\s+(?:от\s+)?(.+)$/);
    if (integralMatch) {
      const result = integral(integralMatch[1]);
      return result
        ? wantsExplanation
          ? `Давай найдём первообразную 🍪\n${integralMatch[1]} → ${result}\nЯ увеличил каждую степень на 1 и разделил коэффициент на новую степень.\nОтвет: ${result}`
          : `Ответ: ${result} 🍪 Что-нибудь ещё?`
        : 'Пока этот интеграл мне не по зубам 🍪 Я автоматически интегрирую многочлены, но буду учиться дальше.';
    }

    if (request.includes('=') && request.includes('x')) {
      const equation = request.replace(/^(?:реши(?:ть)?\s+)?(?:уравнение\s+)?/, '');
      const result = solveEquation(equation);
      if (!result) return null;
      if (wantsExplanation) return `Решаем уравнение вместе 🍪\n${equation}\n${result}\nГотово!`;
      const shortResult = result.replace(/^D = [^.]+\.\s*/u, '').replace(/^D = 0\.\s*/u, '');
      return `Ответ: ${shortResult} 🍪 Что-нибудь ещё?`;
    }

    const remainderMatch = request.match(/^остаток\s+от\s+деления\s+(-?\d+(?:[.,]\d+)?)\s+на\s+(-?\d+(?:[.,]\d+)?)$/u);
    if (remainderMatch) {
      const dividend = Number(remainderMatch[1].replace(',', '.'));
      const divisor = Number(remainderMatch[2].replace(',', '.'));
      if (divisor === 0) return 'На ноль делить нельзя 🍪';
      return `Ответ: ${formatNumber(dividend % divisor)} 🍪 Что-нибудь ещё?`;
    }

    const calculation = request
      .replace(/^(?:посчитай|вычисли|сколько будет)\s*/u, '')
      .replace(/(-?\d+(?:[.,]\d+)?)\s*(?:разделить|поделить|делить)\s+на\s+(-?\d+(?:[.,]\d+)?)/giu, '$1/$2')
      .replace(/(-?\d+(?:[.,]\d+)?)\s+умножить\s+на\s+(-?\d+(?:[.,]\d+)?)/giu, '$1*$2');
    const looksLikeExpression = /\d/.test(calculation)
      && /[+\-*/:^!%()×÷·∙]/.test(calculation)
      && !/[а-я]/iu.test(calculation.replace(/sqrt|sin|cos|tan|tg|ln|log|abs|корень/giu, ''));
    if (looksLikeExpression) {
      try {
        const result = formatNumber(evaluateExpression(calculation));
        return wantsExplanation
          ? `Считаю по порядку действий 🍪\n${calculation} = ${result}\nОтвет: ${result}`
          : `Ответ: ${result} 🍪 Что-нибудь ещё?`;
      } catch (error) {
        return `Я попробовал посчитать, но возникла проблема: ${error.message} 🍪 Проверь запись примера.`;
      }
    }

    const lesson = topicLessons.find(({ keys }) => keys.some((key) => normalized.includes(key)));
    return lesson ? lesson.answer : null;
  }

  const api = { evaluateExpression, solveEquation, derivative, integral, solve, topicLessons };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalScope.CookieMath = api;
}(typeof window !== 'undefined' ? window : globalThis));

