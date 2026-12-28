// src/mykad.js
var STATES = {
  Johor: "01 21 22 23 24",
  Kedah: "02 25 26 27",
  Kelantan: "03 28 29",
  Melaka: "04 30",
  "Negeri Sembilan": "05 31 59",
  Pahang: "06 32 33",
  "Pulau Pinang": "07 34 35",
  Perak: "08 36 37 38 39",
  Perlis: "09 40",
  Selangor: "10 41 42 43 44",
  Terengganu: "11 45 46",
  Sabah: "12 47 48 49",
  Sarawak: "13 50 51 52 53",
  "Kuala Lumpur": "14 54 55 56 57",
  Labuan: "15 58",
  Putrajaya: "16"
};
var PLACE = {};
for (const [state, codes] of Object.entries(STATES)) for (const c of codes.split(" ")) PLACE[c] = state;
function parseId(value, today2 = /* @__PURE__ */ new Date()) {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: false, problem: "No ID number" };
  let d = raw.replace(/[\s\-–.\/]/g, "");
  if (!/^\d+$/.test(d)) return { ok: false, problem: "ID contains letters or symbols" };
  const restored = d.length >= 9 && d.length < 12;
  if (restored) d = d.padStart(12, "0");
  if (d.length !== 12) return { ok: false, problem: `ID has ${d.length} digits, not 12` };
  const yy = +d.slice(0, 2), month = +d.slice(2, 4), day = +d.slice(4, 6);
  let year = 2e3 + yy;
  if (new Date(year, month - 1, day) > today2) year -= 100;
  const date = new Date(year, month - 1, day);
  if (month < 1 || month > 12 || date.getMonth() !== month - 1 || date.getDate() !== day)
    return { ok: false, problem: "First six digits are not a real date" };
  const code = d.slice(6, 8);
  return {
    ok: true,
    id: d,
    year,
    month,
    day,
    gender: +d[11] % 2 ? "Male" : "Female",
    birthplace: PLACE[code] || (+code >= 60 ? "Outside Malaysia" : "Unknown"),
    problem: restored ? "Leading zero was missing from the ID and has been put back" : null
  };
}
var formatId = (d) => `${d.slice(0, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
var isLeap = (y) => new Date(y, 1, 29).getMonth() === 1;
function birthdayIn(p, year) {
  const day = p.month === 2 && p.day === 29 && !isLeap(year) ? 28 : p.day;
  return new Date(year, p.month - 1, day);
}
var midnight = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate());
function nextBirthday(p, today2 = /* @__PURE__ */ new Date()) {
  const t = midnight(today2);
  let date = birthdayIn(p, t.getFullYear());
  if (date < t) date = birthdayIn(p, t.getFullYear() + 1);
  return { date, days: Math.round((date - t) / 864e5), turns: date.getFullYear() - p.year };
}
function ageOn(p, today2 = /* @__PURE__ */ new Date()) {
  return today2.getFullYear() - p.year - (birthdayIn(p, today2.getFullYear()) > midnight(today2) ? 1 : 0);
}

// src/clients.js
var nameKey = (s) => s.toLowerCase().replace(/\b(bin|binti|bt|bte|b|a\s*\/\s*[lp]|[as]\s*\/\s*o|d\s*\/\s*o)\b\.?/g, " ").replace(/[^\p{L}\p{N}]/gu, "");
function buildClients({ rows, map }, today2 = /* @__PURE__ */ new Date()) {
  const byId = /* @__PURE__ */ new Map(), clients2 = [];
  for (const row of rows) {
    const p = parseId(row[map.id], today2), name = row[map.name] || "No name";
    if (!p.ok) {
      clients2.push({ rows: [row], name, p, problem: p.problem });
      continue;
    }
    const same = byId.get(p.id) || [], found = same.find((c2) => nameKey(c2.name) === nameKey(name));
    if (found) {
      found.rows.push(row);
      found.problem ||= p.problem;
      continue;
    }
    const c = { rows: [row], name, p, problem: p.problem, next: nextBirthday(p, today2), age: ageOn(p, today2) };
    clients2.push(c);
    byId.set(p.id, [...same, c]);
  }
  for (const same of byId.values()) if (same.length > 1) same.forEach((c) => {
    c.problem = "Same ID number as a client with a different name";
  });
  return clients2;
}
var valuesOf = (c, i2) => [...new Map(c.rows.map((r) => [r[i2].toLowerCase(), r[i2]])).values()];

// node_modules/read-excel-file/modules/xml/saxen/parser.js
function _typeof(o) {
  "@babel/helpers - typeof";
  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof(o);
}
function Parser_(options) {
  var fromCodePoint = String.fromCodePoint;
  var hasOwnProperty = Object.prototype.hasOwnProperty;
  var ENTITY_PATTERN = /&#(\d+);|&#x([0-9a-fA-F]+);|&(\w+);/g;
  var ENTITY_MAPPING = {
    "amp": "&",
    "apos": "'",
    "gt": ">",
    "lt": "<",
    "quot": '"'
  };
  Object.keys(ENTITY_MAPPING).forEach(function(k) {
    ENTITY_MAPPING[k.toUpperCase()] = ENTITY_MAPPING[k];
  });
  function replaceEntities(_, d, x2, z) {
    if (z) {
      if (hasOwnProperty.call(ENTITY_MAPPING, z)) {
        return ENTITY_MAPPING[z];
      } else {
        return "&" + z + ";";
      }
    }
    if (d) {
      return fromCodePoint(d);
    }
    return fromCodePoint(parseInt(x2, 16));
  }
  function decodeEntities(s) {
    if (s.length > 3 && s.indexOf("&") !== -1) {
      return s.replace(ENTITY_PATTERN, replaceEntities);
    }
    return s;
  }
  var NON_WHITESPACE_OUTSIDE_ROOT_NODE = "non-whitespace outside of root node";
  function error(msg) {
    return new Error(msg);
  }
  function missingNamespaceForPrefix(prefix) {
    return "missing namespace for prefix <" + prefix + ">";
  }
  function getter(getFn) {
    return {
      "get": getFn,
      "enumerable": true
    };
  }
  function setNsEntry(nsMatrix, changes, key, value) {
    if (!(key in changes)) {
      changes[key] = key in nsMatrix ? nsMatrix[key] : null;
    }
    nsMatrix[key] = value;
  }
  function restoreNsMatrix(nsMatrix, changes) {
    var key, value;
    for (key in changes) {
      value = changes[key];
      if (value === null) {
        delete nsMatrix[key];
      } else {
        nsMatrix[key] = value;
      }
    }
  }
  function uriPrefix(prefix) {
    return prefix + "$uri";
  }
  function buildNsMatrix(nsUriToPrefix) {
    var nsMatrix = /* @__PURE__ */ Object.create(null), uri, prefix;
    for (uri in nsUriToPrefix) {
      prefix = nsUriToPrefix[uri];
      nsMatrix[prefix] = prefix;
      nsMatrix[uriPrefix(prefix)] = uri;
    }
    return nsMatrix;
  }
  function isValidCharRef(s, start2) {
    var hex = s.charCodeAt(start2 + 2) === 120, i2 = start2 + (hex ? 3 : 2), first = i2, code = 0, digit2;
    for (; i2 < s.length; i2++) {
      digit2 = s.charCodeAt(i2);
      if (digit2 === 59) {
        return i2 !== first && (code === 9 || code === 10 || code === 13 || code >= 32 && code <= 55295 || code >= 57344 && code <= 65533 || code >= 65536 && code <= 1114111);
      }
      if (digit2 >= 48 && digit2 <= 57) {
        digit2 -= 48;
      } else if (hex && digit2 >= 65 && digit2 <= 70) {
        digit2 -= 55;
      } else if (hex && digit2 >= 97 && digit2 <= 102) {
        digit2 -= 87;
      } else {
        return false;
      }
      code = code * (hex ? 16 : 10) + digit2;
    }
    return false;
  }
  function indexOfInvalidCharRef(s, start2) {
    var index = s.indexOf("&#", start2);
    while (index !== -1) {
      if (!isValidCharRef(s, index)) {
        return index;
      }
      index = s.indexOf("&#", index + 2);
    }
    return -1;
  }
  function isNonAsciiNameStartChar(w) {
    return w > 191 && w < 215 || w > 215 && w < 247 || w > 247 && w < 768 || w > 879 && w < 894 || w > 894 && w < 8192 || w > 8203 && w < 8206 || w > 8303 && w < 8592 || w > 11263 && w < 12272 || w > 12288 && w < 55296 || w > 55295 && w < 56192 || // high surrogate of [#x10000-#xEFFFF]
    w > 63743 && w < 64976 || w > 65007 && w < 65534;
  }
  function isNonAsciiNameChar(w) {
    return isNonAsciiNameStartChar(w) || w === 183 || w > 767 && w < 880 || w > 8254 && w < 8257 || w > 56319 && w < 57344;
  }
  function noopGetContext() {
    return {
      line: 0,
      column: 0
    };
  }
  function throwFunc(err2) {
    throw err2;
  }
  function Parser(options2) {
    if (!this) {
      return new Parser(options2);
    }
    var proxy = options2 && options2["proxy"];
    var onText, onOpenTag, onCloseTag, onCDATA, onError = throwFunc, onWarning, onComment, onQuestion, onAttention;
    var getContext = noopGetContext;
    var streaming = false;
    var rootTagFound = false;
    var leftoverXml = "";
    var maybeNS = false;
    var isNamespace = false;
    var returnError = null;
    var parseStop = false;
    var nsChangesStack, nsMatrix, nodeStack;
    var nsUriToPrefix;
    function handleError2(err2) {
      if (!(err2 instanceof Error)) {
        err2 = error(err2);
      }
      returnError = err2;
      onError(err2, getContext);
    }
    function handleWarning(err2) {
      if (!onWarning) {
        return;
      }
      if (!(err2 instanceof Error)) {
        err2 = error(err2);
      }
      onWarning(err2, getContext);
    }
    this["on"] = function(name, cb) {
      if (typeof cb !== "function") {
        throw error("required args <name, cb>");
      }
      switch (name) {
        case "openTag":
          onOpenTag = cb;
          break;
        case "text":
          onText = cb;
          break;
        case "closeTag":
          onCloseTag = cb;
          break;
        case "error":
          onError = cb;
          break;
        case "warn":
          onWarning = cb;
          break;
        case "cdata":
          onCDATA = cb;
          break;
        case "attention":
          onAttention = cb;
          break;
        // <!XXXXX zzzz="eeee">
        case "question":
          onQuestion = cb;
          break;
        // <? ....  ?>
        case "comment":
          onComment = cb;
          break;
        default:
          throw error("unsupported event: " + name);
      }
      return this;
    };
    this["ns"] = function(nsMap) {
      if (typeof nsMap === "undefined") {
        nsMap = {};
      }
      if (_typeof(nsMap) !== "object") {
        throw error("required args <nsMap={}>");
      }
      var _nsUriToPrefix = /* @__PURE__ */ Object.create(null), k;
      for (k in nsMap) {
        _nsUriToPrefix[k] = nsMap[k];
      }
      isNamespace = true;
      nsUriToPrefix = _nsUriToPrefix;
      return this;
    };
    function resetState() {
      nsChangesStack = isNamespace ? [] : null;
      nsMatrix = isNamespace ? buildNsMatrix(nsUriToPrefix) : null;
      nodeStack = [];
      getContext = noopGetContext;
      parseStop = false;
      returnError = null;
      rootTagFound = false;
      leftoverXml = "";
    }
    this["parse"] = function(xml) {
      if (typeof xml !== "string") {
        throw error("required args <xml=string>");
      }
      if (streaming) {
        throw error("parse during stream; call end() first");
      }
      resetState();
      parse(xml);
      getContext = noopGetContext;
      parseStop = false;
      return returnError;
    };
    this["write"] = function(xml) {
      if (typeof xml !== "string") {
        throw error("required args <xml=string>");
      }
      if (!streaming) {
        resetState();
        streaming = true;
      }
      if (!returnError) {
        leftoverXml = parse(leftoverXml + xml, true) || "";
      }
      return this;
    };
    this["end"] = function() {
      if (!streaming) {
        resetState();
      }
      streaming = false;
      if (!returnError) {
        parse(leftoverXml);
      }
      leftoverXml = "";
      getContext = noopGetContext;
      parseStop = false;
      return returnError;
    };
    this["stop"] = function() {
      parseStop = true;
    };
    function parse(xml) {
      var streaming2 = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
      var elNameCache = null;
      var nsChanges, nsSnapshot, anonymousNsCount = 0, tagStart = false, tagEnd = false, i2 = 0, j = 0, x2, y, q, w, v, xmlns, elementName, _elementName, elementProxy, text;
      var attrsString = "", attrsStart = 0, cachedAttrs;
      function normalizeAttrName(name, defaultAlias) {
        var w2 = name.indexOf(":");
        if (w2 === -1) {
          return name;
        }
        var nsName = nsMatrix[name.substring(0, w2)];
        if (!nsName) {
          handleWarning(missingNamespaceForPrefix(name.substring(0, w2)));
          return null;
        }
        return defaultAlias === nsName ? name.substr(w2 + 1) : nsName + name.substr(w2);
      }
      function getAttrs() {
        if (cachedAttrs !== null) {
          return cachedAttrs;
        }
        var nsUri, nsUriPrefix, defaultAlias = isNamespace && nsMatrix["xmlns"], attrList = isNamespace && maybeNS ? [] : null, i3 = attrsStart, s = attrsString, l = s.length, newalias, value, alias, name, attrs = {}, seenAttrs = /* @__PURE__ */ new Set(), skipAttr, w2, j2;
        parseAttr: for (; i3 < l; i3++) {
          skipAttr = false;
          w2 = s.charCodeAt(i3);
          if (w2 === 32 || w2 < 14 && w2 > 8) {
            continue;
          }
          if (w2 < 65 || w2 > 122 || w2 > 90 && w2 < 97) {
            if (w2 !== 95 && w2 !== 58 && !(w2 > 127 && isNonAsciiNameStartChar(w2))) {
              handleWarning("illegal first char attribute name");
              skipAttr = true;
            }
          }
          for (j2 = i3 + 1; j2 < l; j2++) {
            w2 = s.charCodeAt(j2);
            if (w2 > 96 && w2 < 123 || w2 > 64 && w2 < 91 || w2 > 47 && w2 < 59 || w2 === 46 || // '.'
            w2 === 45 || // '-'
            w2 === 95 || // '_'
            w2 > 127 && isNonAsciiNameChar(w2)) {
              continue;
            }
            if (w2 === 32 || w2 < 14 && w2 > 8) {
              handleWarning("missing attribute value");
              i3 = j2;
              continue parseAttr;
            }
            if (w2 === 61) {
              break;
            }
            handleWarning("illegal attribute name char");
            skipAttr = true;
          }
          name = s.substring(i3, j2);
          if (name === "xmlns:xmlns") {
            handleWarning("illegal declaration of xmlns");
            skipAttr = true;
          }
          w2 = s.charCodeAt(j2 + 1);
          if (w2 === 34) {
            j2 = s.indexOf('"', i3 = j2 + 2);
            if (j2 === -1) {
              j2 = s.indexOf("'", i3);
              if (j2 !== -1) {
                handleWarning("attribute value quote missmatch");
                skipAttr = true;
              }
            }
          } else if (w2 === 39) {
            j2 = s.indexOf("'", i3 = j2 + 2);
            if (j2 === -1) {
              j2 = s.indexOf('"', i3);
              if (j2 !== -1) {
                handleWarning("attribute value quote missmatch");
                skipAttr = true;
              }
            }
          } else {
            handleWarning("missing attribute value quotes");
            skipAttr = true;
            for (j2 = j2 + 1; j2 < l; j2++) {
              w2 = s.charCodeAt(j2 + 1);
              if (w2 === 32 || w2 < 14 && w2 > 8) {
                break;
              }
            }
          }
          if (j2 === -1) {
            handleWarning("missing closing quotes");
            j2 = l;
            skipAttr = true;
          }
          if (!skipAttr) {
            value = s.substring(i3, j2);
          }
          if (name === "xmlns:xml" && value !== "http://www.w3.org/XML/1998/namespace") {
            handleError2("illegal value of xmlns:xml");
          }
          i3 = j2;
          for (; j2 + 1 < l; j2++) {
            w2 = s.charCodeAt(j2 + 1);
            if (w2 === 32 || w2 < 14 && w2 > 8) {
              break;
            }
            if (i3 === j2) {
              handleWarning("illegal character after attribute end");
              skipAttr = true;
            }
          }
          i3 = j2 + 1;
          if (skipAttr) {
            continue parseAttr;
          }
          if (seenAttrs.has(name)) {
            handleWarning("attribute <" + name + "> already defined");
            continue;
          }
          seenAttrs.add(name);
          if (!isNamespace) {
            attrs[name] = value;
            continue;
          }
          if (maybeNS) {
            newalias = name === "xmlns" ? "xmlns" : name.charCodeAt(0) === 120 && name.substr(0, 6) === "xmlns:" ? name.substr(6) : null;
            if (newalias !== null) {
              nsUri = decodeEntities(value);
              nsUriPrefix = uriPrefix(newalias);
              alias = nsUriToPrefix[nsUri];
              if (!alias) {
                if (newalias === "xmlns" || nsUriPrefix in nsMatrix && nsMatrix[nsUriPrefix] !== nsUri) {
                  do {
                    alias = "ns" + anonymousNsCount++;
                  } while (typeof nsMatrix[alias] !== "undefined");
                } else {
                  alias = newalias;
                }
                nsUriToPrefix[nsUri] = alias;
              }
              if (nsMatrix[newalias] !== alias) {
                if (!nsChanges) {
                  nsChanges = /* @__PURE__ */ Object.create(null);
                }
                elNameCache = null;
                nsSnapshot = null;
                setNsEntry(nsMatrix, nsChanges, newalias, alias);
                if (newalias === "xmlns") {
                  setNsEntry(nsMatrix, nsChanges, uriPrefix(alias), nsUri);
                  defaultAlias = alias;
                }
                setNsEntry(nsMatrix, nsChanges, nsUriPrefix, nsUri);
              }
              attrs[name] = value;
              continue;
            }
            attrList.push(name, value);
            continue;
          }
          name = normalizeAttrName(name, defaultAlias);
          if (name === null) {
            continue;
          }
          attrs[name] = value;
        }
        if (maybeNS) {
          for (i3 = 0, l = attrList.length; i3 < l; i3++) {
            name = normalizeAttrName(attrList[i3++], defaultAlias);
            value = attrList[i3];
            if (name === null) {
              continue;
            }
            attrs[name] = value;
          }
        }
        return cachedAttrs = attrs;
      }
      function getParseContext() {
        var splitsRe = /(\r\n|\r|\n)/g;
        var line = 0;
        var column = 0;
        var startOfLine = 0;
        var endOfLine = j;
        var match;
        var data;
        while (i2 >= startOfLine) {
          match = splitsRe.exec(xml);
          if (!match) {
            break;
          }
          endOfLine = match[0].length + match.index;
          if (endOfLine > i2) {
            break;
          }
          line += 1;
          startOfLine = endOfLine;
        }
        if (i2 == -1) {
          column = endOfLine;
          data = xml.substring(j);
        } else if (j === 0) {
          data = xml.substring(j, i2);
        } else {
          column = i2 - startOfLine;
          data = j == -1 ? xml.substring(i2) : xml.substring(i2, j + 1);
        }
        return {
          "data": data,
          "line": line,
          "column": column
        };
      }
      getContext = getParseContext;
      if (proxy) {
        elementProxy = Object.create({}, {
          "name": getter(function() {
            return elementName;
          }),
          "originalName": getter(function() {
            return _elementName;
          }),
          "attrs": getter(getAttrs),
          "ns": getter(function() {
            if (!nsSnapshot) {
              nsSnapshot = Object.assign(/* @__PURE__ */ Object.create(null), nsMatrix);
            }
            return nsSnapshot;
          })
        });
      }
      while (j !== -1) {
        if (xml.charCodeAt(j) === 60) {
          i2 = j;
        } else {
          i2 = xml.indexOf("<", j);
        }
        if (i2 === -1) {
          if (streaming2) {
            return xml.substring(j);
          }
          if (nodeStack.length) {
            return handleError2("unexpected end of file");
          }
          if (!rootTagFound) {
            return handleError2("missing start tag");
          }
          if (j < xml.length) {
            if (xml.substring(j).trim()) {
              handleWarning(NON_WHITESPACE_OUTSIDE_ROOT_NODE);
            }
          }
          return;
        }
        if (!rootTagFound) {
          rootTagFound = true;
        }
        if (j !== i2) {
          if (nodeStack.length) {
            text = xml.substring(j, i2);
            x2 = indexOfInvalidCharRef(text, 0);
            if (x2 !== -1) {
              i2 = j + x2;
              return handleError2("invalid character reference");
            }
            if (onText) {
              onText(text, decodeEntities, getContext);
              if (parseStop) {
                return;
              }
            }
          } else {
            if (xml.substring(j, i2).trim()) {
              handleWarning(NON_WHITESPACE_OUTSIDE_ROOT_NODE);
              if (parseStop) {
                return;
              }
            }
          }
        }
        w = xml.charCodeAt(i2 + 1);
        if (w === 33) {
          q = xml.charCodeAt(i2 + 2);
          if (q === 91 && xml.substr(i2 + 3, 6) === "CDATA[") {
            j = xml.indexOf("]]>", i2);
            if (j === -1) {
              if (streaming2) {
                return xml.substring(i2);
              }
              return handleError2("unclosed cdata");
            }
            if (onCDATA) {
              onCDATA(xml.substring(i2 + 9, j), getContext);
              if (parseStop) {
                return;
              }
            }
            j += 3;
            continue;
          }
          if (q === 45 && xml.charCodeAt(i2 + 3) === 45) {
            j = xml.indexOf("-->", i2);
            if (j === -1) {
              if (streaming2) {
                return xml.substring(i2);
              }
              return handleError2("unclosed comment");
            }
            if (onComment) {
              onComment(xml.substring(i2 + 4, j), decodeEntities, getContext);
              if (parseStop) {
                return;
              }
            }
            j += 3;
            continue;
          }
        }
        if (w === 63) {
          j = xml.indexOf("?>", i2);
          if (j === -1) {
            if (streaming2) {
              return xml.substring(i2);
            }
            return handleError2("unclosed question");
          }
          if (onQuestion) {
            onQuestion(xml.substring(i2, j + 2), getContext);
            if (parseStop) {
              return;
            }
          }
          j += 2;
          continue;
        }
        for (x2 = i2 + 1; ; x2++) {
          v = xml.charCodeAt(x2);
          if (isNaN(v)) {
            if (streaming2) {
              return xml.substring(i2);
            }
            j = -1;
            return handleError2("unclosed tag");
          }
          if (v === 34) {
            q = xml.indexOf('"', x2 + 1);
            if (q === -1 && streaming2) {
              return xml.substring(i2);
            }
            x2 = q !== -1 ? q : x2;
          } else if (v === 39) {
            q = xml.indexOf("'", x2 + 1);
            if (q === -1 && streaming2) {
              return xml.substring(i2);
            }
            x2 = q !== -1 ? q : x2;
          } else if (v === 62) {
            j = x2;
            break;
          }
        }
        if (w === 33) {
          if (onAttention) {
            onAttention(xml.substring(i2, j + 1), decodeEntities, getContext);
            if (parseStop) {
              return;
            }
          }
          j += 1;
          continue;
        }
        cachedAttrs = {};
        if (w === 47) {
          tagStart = false;
          tagEnd = true;
          if (!nodeStack.length) {
            return handleError2("missing open tag");
          }
          x2 = elementName = nodeStack.pop();
          q = i2 + 2 + x2.length;
          if (xml.substring(i2 + 2, q) !== x2) {
            return handleError2("closing tag mismatch");
          }
          for (; q < j; q++) {
            w = xml.charCodeAt(q);
            if (w === 32 || w > 8 && w < 14) {
              continue;
            }
            return handleError2("close tag");
          }
        } else {
          if (xml.charCodeAt(j - 1) === 47) {
            x2 = elementName = xml.substring(i2 + 1, j - 1);
            tagStart = true;
            tagEnd = true;
          } else {
            x2 = elementName = xml.substring(i2 + 1, j);
            tagStart = true;
            tagEnd = false;
          }
          if (!(w > 96 && w < 123 || w > 64 && w < 91 || w === 95 || w === 58 || w > 127 && isNonAsciiNameStartChar(w))) {
            return handleError2("illegal first char nodeName");
          }
          for (q = 1, y = x2.length; q < y; q++) {
            w = x2.charCodeAt(q);
            if (w > 96 && w < 123 || w > 64 && w < 91 || w > 47 && w < 59 || w === 45 || w === 95 || w == 46 || w > 127 && isNonAsciiNameChar(w)) {
              continue;
            }
            if (w === 32 || w < 14 && w > 8) {
              elementName = x2.substring(0, q);
              cachedAttrs = null;
              break;
            }
            return handleError2("invalid nodeName");
          }
          y = indexOfInvalidCharRef(x2, q);
          if (y !== -1) {
            i2 += y + 1;
            return handleError2("invalid character reference");
          }
          if (!tagEnd) {
            nodeStack.push(elementName);
          }
        }
        if (isNamespace) {
          if (tagStart) {
            nsChanges = null;
            if (cachedAttrs === null) {
              if (maybeNS = x2.indexOf("xmlns", q) !== -1) {
                attrsStart = q;
                attrsString = x2;
                getAttrs();
                maybeNS = false;
              }
            }
            if (!tagEnd) {
              nsChangesStack.push(nsChanges);
            }
          }
          _elementName = elementName;
          if (elNameCache === null) {
            elNameCache = /* @__PURE__ */ Object.create(null);
          }
          var _cachedName = elNameCache[elementName];
          if (_cachedName !== void 0) {
            elementName = _cachedName;
          } else {
            w = elementName.indexOf(":");
            if (w !== -1) {
              xmlns = nsMatrix[elementName.substring(0, w)];
              if (!xmlns) {
                return handleError2("missing namespace on <" + _elementName + ">");
              }
              elementName = elementName.substr(w + 1);
            } else {
              xmlns = nsMatrix["xmlns"];
            }
            if (xmlns) {
              elementName = xmlns + ":" + elementName;
            }
            elNameCache[_elementName] = elementName;
          }
        }
        if (tagStart) {
          attrsStart = q;
          attrsString = x2;
          if (onOpenTag) {
            if (proxy) {
              onOpenTag(elementProxy, decodeEntities, tagEnd, getContext);
            } else {
              onOpenTag(elementName, getAttrs, decodeEntities, tagEnd, getContext);
            }
            if (parseStop) {
              return;
            }
          }
        }
        if (tagEnd) {
          if (onCloseTag) {
            onCloseTag(proxy ? elementProxy : elementName, decodeEntities, tagStart, getContext);
            if (parseStop) {
              return;
            }
          }
          if (isNamespace) {
            if (!tagStart) {
              nsChanges = nsChangesStack.pop();
            }
            if (nsChanges) {
              restoreNsMatrix(nsMatrix, nsChanges);
              nsChanges = null;
              elNameCache = null;
              nsSnapshot = null;
            }
          }
        }
        j += 1;
      }
    }
  }
  return new Parser(options);
}

// node_modules/read-excel-file/modules/xml/createXmlParser.saxen.js
function createXmlParser(state, onOpenTag, onCloseTag, onText) {
  var errored = false;
  var mustNotHaveErrored = function mustNotHaveErrored2() {
    if (errored) {
      throw new Error("Errored");
    }
  };
  var resolvePromise;
  var parser = new Parser_();
  var write = function write2(xml) {
    mustNotHaveErrored();
    parser.write(xml);
  };
  var end = function end2() {
    mustNotHaveErrored();
    parser.end();
    resolvePromise();
  };
  var promise = new Promise(function(resolve, reject) {
    resolvePromise = resolve;
    var onerror = function onerror2(error) {
      errored = true;
      throw error;
    };
    var ontext = function ontext2(text, decodeEntities) {
      if (onText) {
        onText(decodeEntities(text), state);
      }
    };
    var oncdata = function oncdata2(text) {
      if (onText) {
        onText(text, state);
      }
    };
    var onopentag = function onopentag2(elementName, getAttributes, decodeEntities, selfClosing, getContext) {
      if (onOpenTag) {
        var attributes = getAttributes();
        for (var name in attributes) {
          attributes[trimXmlnsPrefix(name, true)] = decodeEntities(attributes[name]);
        }
        onOpenTag(trimXmlnsPrefix(elementName), attributes, state);
      }
    };
    var onclosetag = function onclosetag2(elementName) {
      if (onCloseTag) {
        onCloseTag(trimXmlnsPrefix(elementName), state);
      }
    };
    parser.on("error", onerror);
    parser.on("text", ontext);
    parser.on("cdata", oncdata);
    parser.on("openTag", onopentag);
    parser.on("closeTag", onclosetag);
  });
  return {
    promise,
    write,
    end
  };
}
function trimXmlnsPrefix(string, isAttributeName) {
  var i2 = 0;
  while (i2 < string.length) {
    if (string[i2] === ":") {
      if (isAttributeName && i2 === 5 && string.slice(0, 5) === "xmlns") {
      } else {
        return string.slice(i2 + 1);
      }
    }
    i2++;
  }
  return string;
}

// node_modules/read-excel-file/modules/xml/createXmlParser.js
var createXmlParser_default = createXmlParser;

// node_modules/read-excel-file/modules/xlsx/error/InvalidSpreadsheetError.js
function _typeof2(o) {
  "@babel/helpers - typeof";
  return _typeof2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof2(o);
}
function _defineProperties(e, r) {
  for (var t = 0; t < r.length; t++) {
    var o = r[t];
    o.enumerable = o.enumerable || false, o.configurable = true, "value" in o && (o.writable = true), Object.defineProperty(e, _toPropertyKey(o.key), o);
  }
}
function _createClass(e, r, t) {
  return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: false }), e;
}
function _toPropertyKey(t) {
  var i2 = _toPrimitive(t, "string");
  return "symbol" == _typeof2(i2) ? i2 : i2 + "";
}
function _toPrimitive(t, e) {
  if ("object" != _typeof2(t) && "function" != typeof t || !t) return t;
  for (var i2, o, r = _toPrimitive.call, n = "undefined" != typeof Symbol && null != (i2 = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--; ) if ((n || "function" == typeof (i2 = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof2(o = n ? r.call(i2, t, e || "default") : r.call(i2, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
function _classCallCheck(a, o) {
  if (!{}.isPrototypeOf.call(o.prototype, a)) throw new TypeError("Cannot call a class as a function");
}
function _callSuper(t, o, e) {
  return o = _getPrototypeOf(o), _possibleConstructorReturn(t, _isNativeReflectConstruct() ? Reflect.construct(o, e || [], _getPrototypeOf(t).constructor) : o.apply(t, e));
}
function _possibleConstructorReturn(t, e) {
  if (e && ("object" == _typeof2(e) || "function" == typeof e)) return e;
  if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined");
  return _assertThisInitialized(t);
}
function _assertThisInitialized(e) {
  if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
  return e;
}
function _inherits(t, e) {
  if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function");
  t.prototype = Object.create(e && e.prototype, { constructor: { value: t, writable: true, configurable: true } }), Object.defineProperty(t, "prototype", { writable: false }), e && _setPrototypeOf(t, e);
}
function _wrapNativeSuper(t) {
  var r = "function" == typeof Map ? /* @__PURE__ */ new Map() : void 0;
  return _wrapNativeSuper = function _wrapNativeSuper5(t2) {
    if (null === t2 || !_isNativeFunction(t2)) return t2;
    if ("function" != typeof t2) throw new TypeError("Super expression must either be null or a function");
    if (void 0 !== r) {
      if (r.has(t2)) return r.get(t2);
      r.set(t2, Wrapper);
    }
    function Wrapper() {
      return _construct(t2, arguments, _getPrototypeOf(this).constructor);
    }
    return Wrapper.prototype = Object.create(t2.prototype, { constructor: { value: Wrapper, enumerable: false, writable: true, configurable: true } }), _setPrototypeOf(Wrapper, t2);
  }, _wrapNativeSuper(t);
}
function _construct(t, e, r) {
  if (_isNativeReflectConstruct()) return Reflect.construct.apply(null, arguments);
  var o = [null];
  o.push.apply(o, e);
  var p = new (t.bind.apply(t, o))();
  return r && _setPrototypeOf(p, r.prototype), p;
}
function _isNativeReflectConstruct() {
  try {
    var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {
    }));
  } catch (t2) {
  }
  return (_isNativeReflectConstruct = function _isNativeReflectConstruct5() {
    return !!t;
  })();
}
function _isNativeFunction(t) {
  try {
    return -1 !== Function.toString.call(t).indexOf("[native code]");
  } catch (n) {
    return "function" == typeof t;
  }
}
function _setPrototypeOf(t, e) {
  return _setPrototypeOf = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t2, e2) {
    return t2.__proto__ = e2, t2;
  }, _setPrototypeOf(t, e);
}
function _getPrototypeOf(t) {
  return _getPrototypeOf = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t2) {
    return t2.__proto__ || Object.getPrototypeOf(t2);
  }, _getPrototypeOf(t);
}
var InvalidSpreadsheetError = /* @__PURE__ */ (function(_Error) {
  function InvalidSpreadsheetError2(message) {
    var _this;
    _classCallCheck(this, InvalidSpreadsheetError2);
    _this = _callSuper(this, InvalidSpreadsheetError2, [message]);
    _this.name = "InvalidSpreadsheetError";
    return _this;
  }
  _inherits(InvalidSpreadsheetError2, _Error);
  return _createClass(InvalidSpreadsheetError2);
})(/* @__PURE__ */ _wrapNativeSuper(Error));

// node_modules/read-excel-file/modules/xml/parseXml.js
function parseXml(xml, state, onOpenTag, onCloseTag, onText, onProgress) {
  var parser = createXmlParser_default(state, onOpenTag, onCloseTag, onText);
  if (onProgress) {
    parseXmlInChunks(parser, xml, onProgress);
  } else {
    parser.write(xml);
    parser.end();
  }
  return parser.promise.then(function(result) {
    return result;
  }, function(error) {
    var spreadsheetError = new InvalidSpreadsheetError(error.message);
    spreadsheetError.stack = error.stack;
    spreadsheetError.cause = error;
    throw spreadsheetError;
  });
  function parseXmlInChunks(parser2, xml2, onProgress2) {
    var MAX_CHUNK_PROCESSING_TIME = 7;
    var INITIAL_CHUNK_SIZE = 64 * 1024;
    var chunksCount = 0;
    var chunkSize = INITIAL_CHUNK_SIZE;
    var parseNextChunk = function parseNextChunk2() {
      chunksCount++;
      var startedAt = Date.now();
      if (xml2.length > chunkSize) {
        parser2.write(xml2.slice(0, chunkSize));
        if (onProgress2) {
          onProgress2(false);
        }
        xml2 = xml2.slice(chunkSize);
        var chunkProcessingTime = Date.now() - startedAt;
        if (chunkProcessingTime < MAX_CHUNK_PROCESSING_TIME * 0.5) {
          chunkSize *= 2;
        } else if (chunkProcessingTime > MAX_CHUNK_PROCESSING_TIME && chunkSize >= 2 * INITIAL_CHUNK_SIZE) {
          chunkSize /= 2;
        }
        return true;
      } else {
        parser2.write(xml2);
        parser2.end();
        if (onProgress2) {
          onProgress2(true);
        }
        return false;
      }
    };
    while (parseNextChunk()) {
    }
  }
}

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start2) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start2 += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a3 = dutf8(dat), s = _a3.s, r = _a3.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var dzs = function(d, u, c) {
  return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
};
var rzd = function(e) {
  return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
};
var zh = function(d, b, c) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
  var _a3 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a3[0], su = _a3[1], off = _a3[2];
  return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
};
var z64hs = function(d, b, l, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
  }
  return [sc, su, off, 0];
};
function unzipSync(data, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data.length;
  var e = l - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  var o = b4(data, e + 16);
  if (b4(data, e - 20) == 117853008) {
    var ze = b8(data, e - 12);
    if (b4(data, ze) == 101075792) {
      c = b4(data, ze + 32);
      o = b8(data, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a3 = zh(data, o, fnd), c_1 = _a3[0], mtm = _a3[1], sc = _a3[2], su = _a3[3], fn = _a3[4], no = _a3[5], ea = _a3[6], off = _a3[7], b = slzh(data, off);
    o = no;
    if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
      err(13);
    if (!fltr || fltr({
      name: fn,
      compression: c_1,
      mtime: mtm,
      attrs: ea,
      size: sc,
      originalSize: su
    })) {
      if (!c_1)
        files[fn] = slc(data, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_1);
    }
  }
  return files;
}

// node_modules/read-excel-file/modules/zip/UnzipError.js
function _typeof3(o) {
  "@babel/helpers - typeof";
  return _typeof3 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof3(o);
}
function _defineProperties2(e, r) {
  for (var t = 0; t < r.length; t++) {
    var o = r[t];
    o.enumerable = o.enumerable || false, o.configurable = true, "value" in o && (o.writable = true), Object.defineProperty(e, _toPropertyKey2(o.key), o);
  }
}
function _createClass2(e, r, t) {
  return r && _defineProperties2(e.prototype, r), t && _defineProperties2(e, t), Object.defineProperty(e, "prototype", { writable: false }), e;
}
function _toPropertyKey2(t) {
  var i2 = _toPrimitive2(t, "string");
  return "symbol" == _typeof3(i2) ? i2 : i2 + "";
}
function _toPrimitive2(t, e) {
  if ("object" != _typeof3(t) && "function" != typeof t || !t) return t;
  for (var i2, o, r = _toPrimitive2.call, n = "undefined" != typeof Symbol && null != (i2 = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--; ) if ((n || "function" == typeof (i2 = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof3(o = n ? r.call(i2, t, e || "default") : r.call(i2, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
function _classCallCheck2(a, o) {
  if (!{}.isPrototypeOf.call(o.prototype, a)) throw new TypeError("Cannot call a class as a function");
}
function _callSuper2(t, o, e) {
  return o = _getPrototypeOf2(o), _possibleConstructorReturn2(t, _isNativeReflectConstruct2() ? Reflect.construct(o, e || [], _getPrototypeOf2(t).constructor) : o.apply(t, e));
}
function _possibleConstructorReturn2(t, e) {
  if (e && ("object" == _typeof3(e) || "function" == typeof e)) return e;
  if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined");
  return _assertThisInitialized2(t);
}
function _assertThisInitialized2(e) {
  if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
  return e;
}
function _inherits2(t, e) {
  if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function");
  t.prototype = Object.create(e && e.prototype, { constructor: { value: t, writable: true, configurable: true } }), Object.defineProperty(t, "prototype", { writable: false }), e && _setPrototypeOf2(t, e);
}
function _wrapNativeSuper2(t) {
  var r = "function" == typeof Map ? /* @__PURE__ */ new Map() : void 0;
  return _wrapNativeSuper2 = function _wrapNativeSuper5(t2) {
    if (null === t2 || !_isNativeFunction2(t2)) return t2;
    if ("function" != typeof t2) throw new TypeError("Super expression must either be null or a function");
    if (void 0 !== r) {
      if (r.has(t2)) return r.get(t2);
      r.set(t2, Wrapper);
    }
    function Wrapper() {
      return _construct2(t2, arguments, _getPrototypeOf2(this).constructor);
    }
    return Wrapper.prototype = Object.create(t2.prototype, { constructor: { value: Wrapper, enumerable: false, writable: true, configurable: true } }), _setPrototypeOf2(Wrapper, t2);
  }, _wrapNativeSuper2(t);
}
function _construct2(t, e, r) {
  if (_isNativeReflectConstruct2()) return Reflect.construct.apply(null, arguments);
  var o = [null];
  o.push.apply(o, e);
  var p = new (t.bind.apply(t, o))();
  return r && _setPrototypeOf2(p, r.prototype), p;
}
function _isNativeReflectConstruct2() {
  try {
    var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {
    }));
  } catch (t2) {
  }
  return (_isNativeReflectConstruct2 = function _isNativeReflectConstruct5() {
    return !!t;
  })();
}
function _isNativeFunction2(t) {
  try {
    return -1 !== Function.toString.call(t).indexOf("[native code]");
  } catch (n) {
    return "function" == typeof t;
  }
}
function _setPrototypeOf2(t, e) {
  return _setPrototypeOf2 = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t2, e2) {
    return t2.__proto__ = e2, t2;
  }, _setPrototypeOf2(t, e);
}
function _getPrototypeOf2(t) {
  return _getPrototypeOf2 = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t2) {
    return t2.__proto__ || Object.getPrototypeOf(t2);
  }, _getPrototypeOf2(t);
}
var UnzipError = /* @__PURE__ */ (function(_Error) {
  function UnzipError2() {
    _classCallCheck2(this, UnzipError2);
    return _callSuper2(this, UnzipError2, arguments);
  }
  _inherits2(UnzipError2, _Error);
  return _createClass2(UnzipError2);
})(/* @__PURE__ */ _wrapNativeSuper2(Error));
function createUnzipError(error) {
  var unzipError = new UnzipError(error.message);
  if (error.stack) {
    unzipError.stack = error.stack;
  }
  if (Error.captureStackTrace) {
    Error.captureStackTrace(unzipError, createUnzipError);
  }
  unzipError.cause = error;
  return unzipError;
}

// node_modules/read-excel-file/modules/zip/unzipFromUint8ArraySync.js
function unzipFromUint8ArraySync(input, options) {
  try {
    return unzipSync(input, createFlateOptions(options));
  } catch (error) {
    handleError(error);
  }
}
function createFlateOptions() {
  var _ref = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {}, _filter = _ref.filter;
  return {
    // Ignore certain types of files.
    filter: function filter(file) {
      if (_filter) {
        return _filter({
          path: file.name
        });
      }
      return true;
    }
  };
}
function handleError(error) {
  if (typeof error.code === "number") {
    throw createUnzipError(error);
  } else {
    throw error;
  }
}

// node_modules/read-excel-file/modules/xlsx/input/InvalidInputError.js
function _typeof4(o) {
  "@babel/helpers - typeof";
  return _typeof4 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof4(o);
}
function _defineProperties3(e, r) {
  for (var t = 0; t < r.length; t++) {
    var o = r[t];
    o.enumerable = o.enumerable || false, o.configurable = true, "value" in o && (o.writable = true), Object.defineProperty(e, _toPropertyKey3(o.key), o);
  }
}
function _createClass3(e, r, t) {
  return r && _defineProperties3(e.prototype, r), t && _defineProperties3(e, t), Object.defineProperty(e, "prototype", { writable: false }), e;
}
function _toPropertyKey3(t) {
  var i2 = _toPrimitive3(t, "string");
  return "symbol" == _typeof4(i2) ? i2 : i2 + "";
}
function _toPrimitive3(t, e) {
  if ("object" != _typeof4(t) && "function" != typeof t || !t) return t;
  for (var i2, o, r = _toPrimitive3.call, n = "undefined" != typeof Symbol && null != (i2 = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--; ) if ((n || "function" == typeof (i2 = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof4(o = n ? r.call(i2, t, e || "default") : r.call(i2, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
function _classCallCheck3(a, o) {
  if (!{}.isPrototypeOf.call(o.prototype, a)) throw new TypeError("Cannot call a class as a function");
}
function _callSuper3(t, o, e) {
  return o = _getPrototypeOf3(o), _possibleConstructorReturn3(t, _isNativeReflectConstruct3() ? Reflect.construct(o, e || [], _getPrototypeOf3(t).constructor) : o.apply(t, e));
}
function _possibleConstructorReturn3(t, e) {
  if (e && ("object" == _typeof4(e) || "function" == typeof e)) return e;
  if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined");
  return _assertThisInitialized3(t);
}
function _assertThisInitialized3(e) {
  if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
  return e;
}
function _inherits3(t, e) {
  if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function");
  t.prototype = Object.create(e && e.prototype, { constructor: { value: t, writable: true, configurable: true } }), Object.defineProperty(t, "prototype", { writable: false }), e && _setPrototypeOf3(t, e);
}
function _wrapNativeSuper3(t) {
  var r = "function" == typeof Map ? /* @__PURE__ */ new Map() : void 0;
  return _wrapNativeSuper3 = function _wrapNativeSuper5(t2) {
    if (null === t2 || !_isNativeFunction3(t2)) return t2;
    if ("function" != typeof t2) throw new TypeError("Super expression must either be null or a function");
    if (void 0 !== r) {
      if (r.has(t2)) return r.get(t2);
      r.set(t2, Wrapper);
    }
    function Wrapper() {
      return _construct3(t2, arguments, _getPrototypeOf3(this).constructor);
    }
    return Wrapper.prototype = Object.create(t2.prototype, { constructor: { value: Wrapper, enumerable: false, writable: true, configurable: true } }), _setPrototypeOf3(Wrapper, t2);
  }, _wrapNativeSuper3(t);
}
function _construct3(t, e, r) {
  if (_isNativeReflectConstruct3()) return Reflect.construct.apply(null, arguments);
  var o = [null];
  o.push.apply(o, e);
  var p = new (t.bind.apply(t, o))();
  return r && _setPrototypeOf3(p, r.prototype), p;
}
function _isNativeReflectConstruct3() {
  try {
    var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {
    }));
  } catch (t2) {
  }
  return (_isNativeReflectConstruct3 = function _isNativeReflectConstruct5() {
    return !!t;
  })();
}
function _isNativeFunction3(t) {
  try {
    return -1 !== Function.toString.call(t).indexOf("[native code]");
  } catch (n) {
    return "function" == typeof t;
  }
}
function _setPrototypeOf3(t, e) {
  return _setPrototypeOf3 = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t2, e2) {
    return t2.__proto__ = e2, t2;
  }, _setPrototypeOf3(t, e);
}
function _getPrototypeOf3(t) {
  return _getPrototypeOf3 = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t2) {
    return t2.__proto__ || Object.getPrototypeOf(t2);
  }, _getPrototypeOf3(t);
}
var MESSAGES = {
  XLS_FILE_NOT_SUPPORTED: "You passed a legacy `.xls` file. Only `.xlsx` files are supported",
  FILE_NOT_SUPPORTED: "Doesn't look like an `.xlsx` file",
  INVALID_ZIP: "Couldn't unzip `.xlsx` file contents",
  NO_DATA: "No data"
};
var InvalidInputError = /* @__PURE__ */ (function(_Error) {
  function InvalidInputError2(code, cause) {
    var _this;
    _classCallCheck3(this, InvalidInputError2);
    _this = _callSuper3(this, InvalidInputError2, [MESSAGES[code] || code]);
    _this.code = code;
    _this.name = "InvalidInputError";
    _this.cause = cause;
    return _this;
  }
  _inherits3(InvalidInputError2, _Error);
  return _createClass3(InvalidInputError2);
})(/* @__PURE__ */ _wrapNativeSuper3(Error));

// node_modules/read-excel-file/modules/xlsx/input/createFileTypeDetector.js
var ZIP_FILE_SIGNATURE = [80, 75];
var XLS_FILE_SIGNATURE = [208, 207, 17, 224];
var FILE_TYPE_SIGNATURES = [ZIP_FILE_SIGNATURE, XLS_FILE_SIGNATURE];
var XLSX_FILE_TYPE = FILE_TYPE_SIGNATURES.indexOf(ZIP_FILE_SIGNATURE);
var XLS_FILE_TYPE = FILE_TYPE_SIGNATURES.indexOf(XLS_FILE_SIGNATURE);
function createFileTypeDetector() {
  var type;
  var possibleTypes = indexesOf(FILE_TYPE_SIGNATURES);
  var i2 = 0;
  return function(_byte) {
    if (isNaN(type)) {
      var t;
      possibleTypes = possibleTypes.filter(function(typeIndex) {
        if (_byte === FILE_TYPE_SIGNATURES[typeIndex][i2]) {
          if (FILE_TYPE_SIGNATURES[typeIndex].length === i2 + 1) {
            t = typeIndex;
          }
          return true;
        }
      });
      if (possibleTypes.length === 1) {
        type = t;
      } else if (possibleTypes.length === 0) {
        type = -1;
      }
    }
    i2++;
    return type;
  };
}
function indexesOf(array) {
  var indexes = [];
  var i2 = 0;
  while (i2 < array.length) {
    indexes.push(i2);
    i2++;
  }
  return indexes;
}

// node_modules/read-excel-file/modules/xlsx/input/validateInputBytes.js
function _createForOfIteratorHelperLoose(r, e) {
  var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (t) return (t = t.call(r)).next.bind(t);
  if (Array.isArray(r) || (t = _unsupportedIterableToArray(r)) || e && r && "number" == typeof r.length) {
    t && (r = t);
    var o = 0;
    return function() {
      return o >= r.length ? { done: true } : { done: false, value: r[o++] };
    };
  }
  throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _unsupportedIterableToArray(r, a) {
  if (r) {
    if ("string" == typeof r) return _arrayLikeToArray(r, a);
    var t = {}.toString.call(r).slice(8, -1);
    return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
  }
}
function _arrayLikeToArray(r, a) {
  (null == a || a > r.length) && (a = r.length);
  for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  return n;
}
function validateInputBytes(bytes) {
  var fileTypeDetector = createFileTypeDetector();
  for (var _iterator2 = _createForOfIteratorHelperLoose(bytes), _step2; !(_step2 = _iterator2()).done; ) {
    var _byte = _step2.value;
    if (validateNextByte(_byte, fileTypeDetector)) {
      return;
    }
  }
  noFileTypeCouldBeDetermined(bytes.length);
}
function validateNextByte(_byte2, fileTypeDetector) {
  var fileType = fileTypeDetector(_byte2);
  if (fileType !== void 0) {
    if (fileType === XLS_FILE_TYPE) {
      throw new InvalidInputError("XLS_FILE_NOT_SUPPORTED");
    }
    if (fileType < 0) {
      throw new InvalidInputError("FILE_NOT_SUPPORTED");
    }
    return true;
  }
}
function noFileTypeCouldBeDetermined(byteCount) {
  throw new InvalidInputError(byteCount === 0 ? "NO_DATA" : "FILE_NOT_SUPPORTED");
}

// node_modules/read-excel-file/modules/export/filterZipArchiveEntry.js
function filterZipArchiveEntry(_ref) {
  var path = _ref.path;
  return path.endsWith(".xml") || path.endsWith(".xml.rels");
}

// node_modules/read-excel-file/modules/utility/convertArrayBufferOrArrayBufferViewToUint8Array.js
function convertArrayBufferOrArrayBufferViewToUint8Array(input) {
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  return new Uint8Array(input);
}

// node_modules/read-excel-file/modules/utility/checkpoint.js
var latestCheckpointTimestamp;
function checkpoint(name) {
  var now = Date.now();
  var shouldOutputLog = typeof global !== "undefined" ? Boolean(global.READ_EXCEL_FILE_CHECKPOINTS) : typeof window !== "undefined" ? Boolean(window.READ_EXCEL_FILE_CHECKPOINTS) : false;
  if (shouldOutputLog) {
    if (latestCheckpointTimestamp) {
      console.log("  -", now - latestCheckpointTimestamp, "ms");
    }
    console.log("*", name);
  }
  latestCheckpointTimestamp = now;
}
function resetCheckpoint() {
  latestCheckpointTimestamp = void 0;
}

// node_modules/read-excel-file/modules/export/unpackXlsxFileUniversalSingleThread.js
function unpackXlsxFile(input, shouldUseWorker) {
  resetCheckpoint();
  checkpoint("unpack files");
  return getUint8Array(input).then(function(uint8Array) {
    validateInputBytes(uint8Array);
    return unzipFromUint8ArraySync(uint8Array, {
      filter: filterZipArchiveEntry
    });
  }).then(function(result) {
    return result;
  }, function(error) {
    if (error instanceof UnzipError) {
      throw new InvalidInputError("INVALID_ZIP", error.cause);
    } else {
      throw error;
    }
  });
}
function getUint8Array(input) {
  if (input instanceof Blob) {
    return input.arrayBuffer().then(convertArrayBufferOrArrayBufferViewToUint8Array);
  }
  if (input instanceof ArrayBuffer || ArrayBuffer.isView(input)) {
    return Promise.resolve(input).then(convertArrayBufferOrArrayBufferViewToUint8Array);
  }
  return Promise.reject(new InvalidInputError("INPUT_TYPE_NOT_SUPPORTED"));
}

// node_modules/read-excel-file/modules/xlsx/xml/unescapeString.js
function unescapeString(string) {
  if (string.indexOf("_x") < 0) {
    return string;
  }
  return string.replace(/_x([0-9A-Fa-f]{4})_/g, function(_, hex) {
    return String.fromCharCode(parseInt(hex, 16));
  });
}

// node_modules/read-excel-file/modules/xlsx/xml/parseBoolean.js
function parseBoolean(string) {
  if (string === "1" || string === "true") {
    return true;
  }
  if (string === "0" || string === "false") {
    return false;
  }
  throw new InvalidSpreadsheetError("Not a boolean: ".concat(string));
}

// node_modules/read-excel-file/modules/xlsx/xml/parseSummary.js
function parseSummary(content, parseXml2) {
  var state = createInitialState();
  return parseXml2(content, state, onOpenTag, null, null).then(function() {
    return getResultFromState(state);
  });
  function createInitialState() {
    return {
      workbookPr: void 0,
      sheets: []
    };
  }
  function getResultFromState(state2) {
    return {
      epoch1904: state2.workbookPr ? state2.workbookPr.epoch1904 : false,
      sheets: state2.sheets
    };
  }
  function onOpenTag(tagName, attributes, state2) {
    if (tagName === "workbookPr") {
      if (!state2.workbookPr) {
        state2.workbookPr = {};
        if (attributes.date1904) {
          state2.workbookPr.epoch1904 = parseBoolean(attributes.date1904);
        }
      }
    } else if (tagName === "sheet") {
      if (attributes.name) {
        state2.sheets.push({
          // `sheetId` attribute value is an arbitrary, `1`-based unique positive integer
          // assigned to a worksheet, typically starting at `1` for the first sheet.
          //  Deleting and adding new sheets might cause the sheetId values to become non-sequential.
          // For example, `sheetId`s could be `1`, `2`, `4`, if sheet `3` was deleted.
          id: Number(attributes.sheetId),
          // A sheet name could potentially include _xHHHH_ escaped characters.
          name: unescapeString(attributes.name),
          relationId: attributes.id
        });
      }
    }
  }
}

// node_modules/read-excel-file/modules/xlsx/xml/parseFilePaths.js
function parseFilePaths(content, parseXml2) {
  var RELATIONSHIPS_BASE_URL_TRANSITIONAL_STANDARD = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  var RELATIONSHIPS_BASE_URL_STRICT_STANDARD = "http://purl.oclc.org/ooxml/officeDocument/relationships/";
  var state = createInitialState();
  return parseXml2(content, state, onOpenTag, null, null).then(function() {
    return getResultFromState(state);
  });
  function createInitialState() {
    return {
      // `sheets` contains the paths to `sheet.xml` files by sheet ID.
      // Here it uses `Object.create(null)` instead of just `{}` to work around
      // a bug when sheet name could be same as a "hidden" property of `{}`,
      // resulting in such sheets being "lost" later when calling `Object.keys(sheets)`.
      // https://github.com/catamphetamine/read-excel-file/pull/138
      sheets: /* @__PURE__ */ Object.create(null),
      sharedStrings: void 0,
      styles: void 0
    };
  }
  function getResultFromState(state2) {
    return state2;
  }
  function onOpenTag(tagName, attributes, state2) {
    if (tagName === "Relationship") {
      addFilePathForRelation(state2, attributes.Id, attributes.Type, attributes.Target);
    }
  }
  function addFilePathForRelation(state2, id, type, target) {
    switch (type) {
      case RELATIONSHIPS_BASE_URL_TRANSITIONAL_STANDARD + "styles":
      case RELATIONSHIPS_BASE_URL_STRICT_STANDARD + "styles":
        state2.styles = getFilePathFromRelationTarget(target);
        break;
      case RELATIONSHIPS_BASE_URL_TRANSITIONAL_STANDARD + "sharedStrings":
      case RELATIONSHIPS_BASE_URL_STRICT_STANDARD + "sharedStrings":
        state2.sharedStrings = getFilePathFromRelationTarget(target);
        break;
      case RELATIONSHIPS_BASE_URL_TRANSITIONAL_STANDARD + "worksheet":
      case RELATIONSHIPS_BASE_URL_STRICT_STANDARD + "worksheet":
        state2.sheets[id] = getFilePathFromRelationTarget(target);
        break;
    }
  }
  function getFilePathFromRelationTarget(path) {
    if (path[0] === "/") {
      return path.slice("/".length);
    }
    return "xl/" + path;
  }
}

// node_modules/read-excel-file/modules/xlsx/xml/parseStyles.js
function _typeof5(o) {
  "@babel/helpers - typeof";
  return _typeof5 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof5(o);
}
var _excluded = ["xfId"];
function ownKeys(e, r) {
  var t = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var o = Object.getOwnPropertySymbols(e);
    r && (o = o.filter(function(r2) {
      return Object.getOwnPropertyDescriptor(e, r2).enumerable;
    })), t.push.apply(t, o);
  }
  return t;
}
function _objectSpread(e) {
  for (var r = 1; r < arguments.length; r++) {
    var t = null != arguments[r] ? arguments[r] : {};
    r % 2 ? ownKeys(Object(t), true).forEach(function(r2) {
      _defineProperty(e, r2, t[r2]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r2) {
      Object.defineProperty(e, r2, Object.getOwnPropertyDescriptor(t, r2));
    });
  }
  return e;
}
function _defineProperty(e, r, t) {
  return (r = _toPropertyKey4(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey4(t) {
  var i2 = _toPrimitive4(t, "string");
  return "symbol" == _typeof5(i2) ? i2 : i2 + "";
}
function _toPrimitive4(t, e) {
  if ("object" != _typeof5(t) && "function" != typeof t || !t) return t;
  for (var i2, o, r = _toPrimitive4.call, n = "undefined" != typeof Symbol && null != (i2 = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--; ) if ((n || "function" == typeof (i2 = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof5(o = n ? r.call(i2, t, e || "default") : r.call(i2, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
function _objectWithoutProperties(e, t) {
  if (null == e) return {};
  var o, r, i2 = _objectWithoutPropertiesLoose(e, t);
  if (Object.getOwnPropertySymbols) {
    var n = Object.getOwnPropertySymbols(e);
    for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i2[o] = e[o]);
  }
  return i2;
}
function _objectWithoutPropertiesLoose(r, e) {
  if (null == r) return {};
  var t = {};
  for (var n in r) if ({}.hasOwnProperty.call(r, n)) {
    if (-1 !== e.indexOf(n)) continue;
    t[n] = r[n];
  }
  return t;
}
function parseStyles(content, parseXml2) {
  var state = createInitialState();
  return parseXml2(content, state, onOpenTag, onCloseTag, null).then(function() {
    return getResultFromState(state);
  });
  function createInitialState() {
    return {
      numberFormats: [],
      baseStyles: [],
      // The first `164` elements of the `styles` array are going to be `undefined`
      // because those represent the built-in "default" styles in `.xlsx` specification.
      // These "default" styles have IDs from `0` to `163`, i.e. according to their index.
      styles: [],
      cellStyleXfs: false,
      cellXfs: false
    };
  }
  function getResultFromState(state2) {
    return state2.styles.map(function(style) {
      if (style.xfId) {
        var xfId = style.xfId, styleProperties = _objectWithoutProperties(style, _excluded);
        return _objectSpread(_objectSpread({}, state2.baseStyles[xfId]), styleProperties);
      } else {
        return style;
      }
    });
  }
  function onOpenTag(tagName, attributes, state2) {
    if (tagName === "numFmt") {
      var numFmtId = Number(attributes.numFmtId);
      var numberFormat = {
        id: numFmtId
      };
      if (numFmtId >= 100) {
        numberFormat.template = unescapeString(attributes.formatCode);
      }
      state2.numberFormats[numFmtId] = numberFormat;
    } else if (tagName === "cellStyleXfs") {
      state2.cellStyleXfs = true;
    } else if (tagName === "cellXfs") {
      state2.cellXfs = true;
    } else if (tagName === "xf") {
      if (state2.cellStyleXfs) {
        state2.baseStyles.push(parseCellStyle(attributes));
      } else if (state2.cellXfs) {
        var style = parseCellStyle(attributes, state2.numberFormats);
        if (attributes.xfId) {
          style.xfId = Number(attributes.xfId);
        }
        state2.styles.push(style);
      }
    }
  }
  function onCloseTag(tagName, state2) {
    if (tagName === "cellStyleXfs") {
      state2.cellStyleXfs = false;
    } else if (tagName === "cellXfs") {
      state2.cellXfs = false;
    }
  }
  function parseCellStyle(attributes, numberFormats) {
    var style = {};
    if (attributes.numFmtId) {
      var numFmtId = Number(attributes.numFmtId);
      if (numberFormats && numberFormats[numFmtId]) {
        style.numberFormat = numberFormats[numFmtId];
      } else {
        style.numberFormat = {
          id: numFmtId
        };
      }
    }
    return style;
  }
}

// node_modules/read-excel-file/modules/xlsx/xml/parseSharedStrings.js
function parseSharedStrings(content, parseXml2) {
  var state = createInitialState();
  return parseXml2(content, state, onOpenTag, onCloseTag, onText).then(function() {
    return getResultFromState(state);
  });
  function createInitialState() {
    return {
      si: void 0,
      strings: []
    };
  }
  function getResultFromState(state2) {
    return state2.strings;
  }
  function onOpenTag(tagName, attributes, state2) {
    if (tagName === "si") {
      state2.si = createInitialStateInSharedString();
    } else if (state2.si) {
      onOpenTagInSharedString(tagName, attributes, state2.si);
    }
  }
  function onCloseTag(tagName, state2) {
    if (tagName === "si") {
      state2.strings.push(unescapeString(state2.si.string));
      state2.si = void 0;
    } else if (state2.si) {
      onCloseTagInSharedString(tagName, state2.si);
    }
  }
  function onText(text, state2) {
    if (state2.si) {
      onTextInSharedString(text, state2.si);
    }
  }
  function createInitialStateInSharedString() {
    return {
      t: false,
      r: false,
      rPh: false,
      string: ""
    };
  }
  function onOpenTagInSharedString(tagName, attributes, state2) {
    if (tagName === "t") {
      state2.t = true;
    } else if (tagName === "r") {
      state2.r = true;
    } else if (tagName === "rPh") {
      state2.rPh = true;
    }
  }
  function onCloseTagInSharedString(tagName, state2) {
    if (tagName === "t") {
      state2.t = false;
    } else if (tagName === "r") {
      state2.r = false;
    } else if (tagName === "rPh") {
      state2.rPh = false;
    }
  }
  function onTextInSharedString(text, state2) {
    if (state2.rPh) {
    } else if (state2.t) {
      state2.string += text;
    }
  }
}

// node_modules/read-excel-file/modules/xlsx/date/convertXlsxDateSerialNumberToNumericTimestamp.js
function convertXlsxDateSerialNumberToNumericTimestamp(excelSerialDate, epoch1904) {
  var ONE_DAY_OFFSET_IN_EXCEL = 1;
  var NUMBER_OF_LEAP_YEARS_BETWEEN_1900_AND_1970 = 17;
  var MARCH_1ST_1900_ERRONEOUS_OFFSET_IN_EXCEL = 1;
  var DAY = 24 * 60 * 60 * 1e3;
  var DAYS_IN_YEAR = 365;
  var EPOCH_1904_OFFSET_IN_EXCEL = ONE_DAY_OFFSET_IN_EXCEL + MARCH_1ST_1900_ERRONEOUS_OFFSET_IN_EXCEL + (1904 - 1900) * DAYS_IN_YEAR;
  if (epoch1904) {
    excelSerialDate += EPOCH_1904_OFFSET_IN_EXCEL;
  }
  var daysInUnixEpoch = excelSerialDate - ONE_DAY_OFFSET_IN_EXCEL - (excelSerialDate >= 60 ? MARCH_1ST_1900_ERRONEOUS_OFFSET_IN_EXCEL : 0) - ((1970 - 1900) * DAYS_IN_YEAR + NUMBER_OF_LEAP_YEARS_BETWEEN_1900_AND_1970);
  return Math.round(daysInUnixEpoch * DAY);
}

// node_modules/read-excel-file/modules/xlsx/date/isDateFormat.js
var DATE_FORMAT_POSTFIX_THAT_ALLOWS_ANY_ARBITRARY_TEXT_INPUT = /;@$/;
var DATE_FORMAT_TOKEN_SPLITTER_REG_EXP = /[^a-z0#\?%]+/;
function isDateFormat(formatId3, template, dateFormatDetectionCache) {
  var cachedResult = dateFormatDetectionCache[formatId3];
  if (cachedResult === void 0) {
    return dateFormatDetectionCache[formatId3] = isDateFormatTemplate(template);
  }
  return cachedResult;
}
function isDateFormatTemplate(template) {
  template = template.toLowerCase();
  template = template.replace(DATE_FORMAT_POSTFIX_THAT_ALLOWS_ANY_ARBITRARY_TEXT_INPUT, "");
  template = template.replace(/\\./g, " ");
  var templates = template.split(";");
  return templates.some(isDateFormatSubTemplate);
  function isDateFormatSubTemplate(template2) {
    template2 = template2.replace(/"[^"]*"/g, " ");
    template2 = template2.replace(/(\[([smh])\2*\]|[smh]{1,2})[\.\,]00?0?/g, "$1");
    template2 = template2.replace(/\[([smh])\1*\]/g, "$1");
    template2 = template2.replace(/\[[^\]]*\]/g, "");
    template2 = template2.replace(/g(?=e)/g, "g ");
    var tokens = template2.split(DATE_FORMAT_TOKEN_SPLITTER_REG_EXP).filter(function(_) {
      return _;
    });
    return tokens.length === 0 ? false : tokens.every(function(token) {
      return DATE_FORMAT_TEMPLATE_ATOMIC_TOKENS.indexOf(token) >= 0 || // Date format tokens could be written next to each other without any separator.
      // Example: `yyyymmdd` displays "20251216", `hhmm` displays "1330".
      // In that case, every run of the same letter should be a valid date format token.
      // Example: "yyyymmdd" → ["yyyy", "mm", "dd"].
      //
      // A token that has anything else than letters in it, such as "0" in "00e",
      // is not split because it could only come from a numeric format.
      //
      // The "\1" part of the reg exp below is called a "backreference", and "\1*" basically means
      // any number of occurences of the "([a-z])" capture group, so "([a-z])\1*" matches "y", "yy",
      // "yyyy", etc, but it won't match "ym".
      //
      /^[a-z]+$/.test(token) && token.match(/([a-z])\1*/g).every(function(_) {
        return DATE_FORMAT_TEMPLATE_ATOMIC_TOKENS.indexOf(_) >= 0;
      });
    });
  }
}
var DATE_FORMAT_TEMPLATE_ATOMIC_TOKENS = [
  // Seconds.
  "s",
  // Seconds (min two digits). Example: "05".
  "ss",
  // Minutes. Could also means months, depending on the context. Example: "5".
  "m",
  // Minutes (min two digits). Could also means months, depending on the context. Example: "05".
  "mm",
  // Hours. Example: "1".
  "h",
  // Hours (min two digits). Example: "01".
  "hh",
  // "am" part of "am/pm" or "AM/PM".
  "am",
  // "pm" part of "am/pm" or "AM/PM".
  "pm",
  // "a" part of "a/p" or "A/P".
  "a",
  // "p" part of "a/p" or "A/P".
  "p",
  // Day. Example: "1"
  "d",
  // Day (min two digits). Example: "01"
  "dd",
  // Short, three-letter abbreviation for the day of the week. Example: "Mon"
  "ddd",
  // Full name of the day of the week. Example: "Monday"
  "dddd",
  // Abbreviated weekday name. Example: "Mon", "Tue"
  "aaa",
  // Full weekday name. Example: "Monday", "Tuesday"
  "aaaa",
  // First letter of the weekday name. Example: "M", "T"
  "aaaaa",
  // Month (numeric). Could also mean minutes, depending on the context. Example: "1".
  "m",
  // Month (numeric, min two digits). Could also mean minutes, depending on the context. Example: "01".
  "mm",
  // Month (shortened month name). Example: "Jan".
  "mmm",
  // Month (full month name). Example: "January".
  "mmmm",
  // Month (first letter). Example: "J".
  "mmmmm",
  // Excel typically treats a single `y` the same as `yy` in custom formatting,
  // though standard practice is using `yy` or `yyyy`.
  "y",
  // Two-digit year, with a leading zero if needed. Example: "01".
  "yy",
  // Full year. Example: "2001".
  "yyyy",
  //
  // `e` or `ee` token stands for "era year" and represents an era-based year,
  // primarily supporting Japanese, Taiwanese, or Minguo/Buddhist calendar systems.
  // An example of an "era year" would be Heisei or Reiwa year numbers,
  // or Buddhist Era years which are Gregorian years plus 543.
  //
  // * `e` outputs the era year as a 4-digit (or unpadded) number.
  //   For example, `2026` or `115` depending on the active regional era.
  //   In standard Western/Gregorian locales, Excel often falls back to treating `e`
  //   similarly to a regular year layout.
  //
  // * `ee` outputs a 2-digit padded era year. For example, `26` or `15`.
  //
  // * `eeee` — While `yyyy` is the standard token for a 4-digit year,
  //   `eeee` is historically used for specialized international calendar eras
  //   (like the Japanese or Taiwanese imperial eras). However, in standard
  //   Western/Gregorian system locales, Excel treats `eeee` exactly like `yyyy`.
  "e",
  "ee",
  "eeee",
  //
  // `g`, `gg` and `ggg` tokens stand for the name of an era, such as
  // the Japanese era "令和" or "R", or the Taiwanese era "中華民國" or "民國".
  // They're commonly followed by an era year: `ggge` or `ge`.
  //
  // * `g` — Short era name. Example: "R" or "民國".
  // * `gg` — Abbreviated era name. Example: "令".
  // * `ggg` — Full era name. Example: "令和" or "中華民國".
  "g",
  "gg",
  "ggg",
  //
  // `b`, `bb` and `bbbb` tokens stand for a Buddhist Era year,
  // which is a Gregorian year plus 543.
  //
  // * `bb` — Two-digit Buddhist Era year. Example: "67".
  // * `bbbb` — Full Buddhist Era year. Example: "2567".
  //
  // Excel saves a single `b` as `bb`.
  "b",
  "bb",
  "bbbb"
];

// node_modules/read-excel-file/modules/xlsx/date/isDateFormatId.js
function _createForOfIteratorHelperLoose2(r, e) {
  var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (t) return (t = t.call(r)).next.bind(t);
  if (Array.isArray(r) || (t = _unsupportedIterableToArray2(r)) || e && r && "number" == typeof r.length) {
    t && (r = t);
    var o = 0;
    return function() {
      return o >= r.length ? { done: true } : { done: false, value: r[o++] };
    };
  }
  throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _unsupportedIterableToArray2(r, a) {
  if (r) {
    if ("string" == typeof r) return _arrayLikeToArray2(r, a);
    var t = {}.toString.call(r).slice(8, -1);
    return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray2(r, a) : void 0;
  }
}
function _arrayLikeToArray2(r, a) {
  (null == a || a > r.length) && (a = r.length);
  for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  return n;
}
function isDateFormatId(id) {
  return BUILT_IN_DATE_FORMAT_IDS.indexOf(id) >= 0;
}
var LOCALE_INDEPENDENT_BUILT_IN_DATE_FORMAT_IDS = [
  14,
  // mm-dd-yy
  15,
  // d-mmm-yy
  16,
  // d-mmm
  17,
  // mmm-yy
  18,
  // h:mm AM/PM
  19,
  // h:mm:ss AM/PM
  20,
  // h:mm
  21,
  // h:mm:ss
  22,
  // m/d/yy h:mm
  45,
  // mm:ss
  46,
  // [h]:mm:ss
  47
  // mmss.0
];
var MAINLAND_CHINESE_OR_TAIWANESE_LOCALE_BUILT_IN_DATE_FORMAT_IDS = [
  27,
  // [$-404]e/m/d OR yyyy"年"m"月"
  28,
  // [$-404]e"年"m"月"d"日" OR m"月"d"日"
  29,
  // [$-404]e"年"m"月"d"日" OR m"月"d"日"
  30,
  // m/d/yy OR m-d-yy
  31,
  // yyyy"年"m"月"d"日" OR yyyy"年"m"月"d"日"
  32,
  // hh"時"mm"分" OR h"时"mm"分"
  33,
  // hh"時"mm"分"ss"秒" OR h"时"mm"分"ss"秒"
  34,
  // 上午/下午hh"時"mm"分" OR 上午/下午h"时"mm"分"
  35,
  // 上午/下午hh"時"mm"分"ss"秒" OR 上午/下午h"时"mm"分"ss"秒"
  36,
  // [$-404]e/m/d OR yyyy"年"m"月"
  50,
  // [$-404]e/m/d OR yyyy"年"m"月"
  51,
  // [$-404]e"年"m"月"d"日" OR m"月"d"日"
  52,
  // 上午/下午hh"時"mm"分" OR yyyy"年"m"月"
  53,
  // 上午/下午hh"時"mm"分"ss"秒" OR m"月"d"日"
  54,
  // [$-404]e"年"m"月"d"日" OR m"月"d"日"
  55,
  // 上午/下午hh"時"mm"分" OR 上午/下午h"时"mm"分"
  56,
  // 上午/下午hh"時"mm"分"ss"秒" OR 上午/下午h"时"mm"分"ss"秒"
  57,
  // [$-404]e/m/d OR yyyy"年"m"月"
  58
  // [$-404]e"年"m"月"d"日" OR m"月"d"日"
];
var JAPANESE_OR_KOREAN_LOCALE_BUILT_IN_DATE_FORMAT_IDS = [
  27,
  // [$-411]ge.m.d OR yyyy"年" mm"月" dd"日"
  28,
  // [$-411]ggge"年"m"月"d"日" OR mm-dd
  29,
  // [$-411]ggge"年"m"月"d"日" OR mm-dd
  30,
  // m/d/yy OR mm-dd-yy
  31,
  // yyyy"年"m"月"d"日" OR yyyy"년" mm"월" dd"일"
  32,
  // h"時"mm"分" OR h"시" mm"분"
  33,
  // h"時"mm"分"ss"秒" OR h"시" mm"분" ss"초"
  34,
  // yyyy"年"m"月" OR yyyy-mm-dd
  35,
  // m"月"d"日" OR yyyy-mm-dd
  36,
  // [$-411]ge.m.d OR yyyy"年" mm"月" dd"日"
  50,
  // [$-411]ge.m.d OR yyyy"年" mm"月" dd"日"
  51,
  // [$-411]ggge"年"m"月"d"日" OR mm-dd
  52,
  // yyyy"年"m"月" OR yyyy-mm-dd
  53,
  // m"月"d"日" OR yyyy-mm-dd
  54,
  // [$-411]ggge"年"m"月"d"日" OR mm-dd
  55,
  // yyyy"年"m"月" OR yyyy-mm-dd
  56,
  // m"月"d"日" OR yyyy-mm-dd
  57,
  // [$-411]ge.m.d OR yyyy"年" mm"月" dd"日"
  58
  // [$-411]ggge"年"m"月"d"日" OR mm-dd
];
var THAI_LOCALE_BUILT_IN_DATE_FORMAT_IDS = [
  71,
  // ว/ด/ปปปป
  72,
  // ว-ดดด-ปป
  73,
  // ว-ดดด
  74,
  // ดดด-ปป
  75,
  // ช:นน
  76,
  // ช:นน:ทท
  77,
  // ว/ด/ปปปป ช:นน
  78,
  // นน:ทท
  79,
  // [ช]:นน:ทท
  80,
  // นน:ทท.0
  81
  // d/m/bb
];
var BUILT_IN_DATE_FORMAT_IDS = LOCALE_INDEPENDENT_BUILT_IN_DATE_FORMAT_IDS.concat(
  // Add Mainland Chinese or Taiwanese date format IDs that haven't already been added.
  MAINLAND_CHINESE_OR_TAIWANESE_LOCALE_BUILT_IN_DATE_FORMAT_IDS
).concat(
  // Add Japanese or Korean date format IDs that haven't already been added.
  JAPANESE_OR_KOREAN_LOCALE_BUILT_IN_DATE_FORMAT_IDS.filter(function(numberFormatId) {
    return MAINLAND_CHINESE_OR_TAIWANESE_LOCALE_BUILT_IN_DATE_FORMAT_IDS.indexOf(numberFormatId) < 0;
  })
).concat(
  // Add Thai date format IDs that haven't already been added.
  THAI_LOCALE_BUILT_IN_DATE_FORMAT_IDS.filter(function(numberFormatId) {
    return MAINLAND_CHINESE_OR_TAIWANESE_LOCALE_BUILT_IN_DATE_FORMAT_IDS.indexOf(numberFormatId) < 0;
  }).filter(function(numberFormatId) {
    return JAPANESE_OR_KOREAN_LOCALE_BUILT_IN_DATE_FORMAT_IDS.indexOf(numberFormatId) < 0;
  })
);
var IS_DATE_FORMAT_BY_NUMBER_FORMAT_ID = [];
for (_iterator = _createForOfIteratorHelperLoose2(BUILT_IN_DATE_FORMAT_IDS); !(_step = _iterator()).done; ) {
  formatId2 = _step.value;
  IS_DATE_FORMAT_BY_NUMBER_FORMAT_ID[formatId2] = true;
}
var formatId2;
var _iterator;
var _step;

// node_modules/read-excel-file/modules/xlsx/date/isDateFormatStyle.js
function isDateFormatStyle(style, defaultDateFormat, shouldGuessDateFormatFromNumberFormatTemplate, dateFormatDetectionCache) {
  if (!style.numberFormat) {
    return false;
  }
  if (
    // Whether it's a "number format" that's conventionally used for storing date timestamps.
    isDateFormatId(style.numberFormat.id) || // Whether it's a "number format" that uses a "formatting template"
    // that the developer is certain is a date formatting template.
    defaultDateFormat && style.numberFormat.template === defaultDateFormat || // Whether the "smart formatting template" feature is not disabled
    // and it has detected that it's a date formatting template by looking at it.
    shouldGuessDateFormatFromNumberFormatTemplate && style.numberFormat.template && isDateFormat(style.numberFormat.id, style.numberFormat.template, dateFormatDetectionCache)
  ) {
    return true;
  }
  return false;
}

// node_modules/read-excel-file/modules/xlsx/date/parseDateString.js
var ISO_TIME_REG_EXP = /^(\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?$/;
var ISO_DATE_TIME_WITHOUT_TIME_ZONE_REG_EXP = /^\d{4}-\d{2}-\d{2}T[\d:.]+$/;
function parseDateString(string, epoch1904) {
  var timeMatch = string.match(ISO_TIME_REG_EXP);
  if (timeMatch) {
    var hours = Number(timeMatch[1]);
    var minutes = Number(timeMatch[2]);
    var seconds = timeMatch[3] ? Number(timeMatch[3]) : 0;
    var fractionalSeconds = timeMatch[4] ? Number(timeMatch[4]) : 0;
    if (hours > 23 || minutes > 59 || seconds > 59) {
      return /* @__PURE__ */ new Date(Infinity);
    }
    return new Date(convertXlsxDateSerialNumberToNumericTimestamp((hours * 60 * 60 + minutes * 60 + seconds + fractionalSeconds) / (24 * 60 * 60), epoch1904));
  }
  if (ISO_DATE_TIME_WITHOUT_TIME_ZONE_REG_EXP.test(string)) {
    string += "Z";
  }
  return new Date(string);
}

// node_modules/read-excel-file/modules/xlsx/xml/parseSheetDataCell.js
function _slicedToArray(r, e) {
  return _iterableToArrayLimit(r, e) || _unsupportedIterableToArray3(r, e) || _nonIterableRest();
}
function _nonIterableRest() {
  throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _unsupportedIterableToArray3(r, a) {
  if (r) {
    if ("string" == typeof r) return _arrayLikeToArray3(r, a);
    var t = {}.toString.call(r).slice(8, -1);
    return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray3(r, a) : void 0;
  }
}
function _arrayLikeToArray3(r, a) {
  (null == a || a > r.length) && (a = r.length);
  for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  return n;
}
function _iterableToArrayLimit(r, l) {
  var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r;
  if (null != t) {
    var e, n, i2, a, o = [], u = true, f = false;
    try {
      if (i2 = (t = t.call(r)).next, 0 === l) {
        if (Object(t) !== t) return;
        u = false;
      } else for (; !(u = (e = i2.call(t)).done) && (o.push(e.value), o.length !== l); u = true) ;
    } catch (r2) {
      f = true, n = r2;
    } finally {
      try {
        if (!u && null != (a = t["return"]) && (a = a.call(t), Object(a) !== a)) return;
      } finally {
        if (f) throw n;
      }
    }
    return o;
  }
}
var EMPTY_CELL_VALUE = null;
var EMPTY_CELL = [null, EMPTY_CELL_VALUE];
function parseCell(t, s, v, inlineString, _ref) {
  var _ref2 = _slicedToArray(_ref, 7), sharedStrings = _ref2[0], styles = _ref2[1], epoch1904 = _ref2[2], dateFormatDetectionCache = _ref2[3], defaultDateFormat = _ref2[4], dateTemplateParser = _ref2[5], parseNumberCustom = _ref2[6];
  switch (t || "n") {
    // `t="str"` means that the cell value is calculated using a formula and the result value is a string.
    // If the result was something else, like a boolean or a number, then the `t` attribute value would be different.
    //
    // The formula is defined as the text of a child `<f/>` element.
    //
    // It could optionally include a `<v/>` element whose text is the cached result
    // of the calculation from the last time the file was saved in a spreadsheet editor application.
    //
    // An optional `<v/>` element holds a pre-computed result of the formula defined by `<f/>`.
    //
    // Example:
    //
    // <c r="B3" t="str">
    // 	<f>CONCATENATE(C1,D1)</f>
    // 	<v>C1ValueD1Value</v>
    // </c>
    //
    // Here's a guide on formulas in XLSX files:
    // https://github.com/MiniMax-AI/skills/blob/main/skills/minimax-xlsx/references/validate.md
    //
    case "str":
      if (v === void 0) {
        return "VALUE_MISSING";
      }
      if (!v) {
        return EMPTY_CELL;
      }
      return ["s", v];
    // `t="inlineStr"` means that `<is/>` holds the string value.
    //
    // Inside a `<c t="inlineStr"/>`, the specification requires there to exist an `<is/>` element,
    // and within that `<is/>` element it requires to exist a `<t/>` element.
    //
    // Example:
    //
    // <c r="A1" s="1" t="inlineStr">
    //   <is>
    //     <t>
    //       Test 123
    //     </t>
    //   </is>
    // </c>
    //
    case "inlineStr":
      if (inlineString === void 0) {
        return "VALUE_MISSING";
      }
      return ["s", inlineString];
    // `type="s"` means that the string value is stored in the Shared Strings Table.
    // This way it attempts to compress the `.xlsx` file by reusing all string values
    // in case they repeat throughout the spreadsheet.
    //
    // This optimization can't be used when writing an `.xlsx` file in a "streaming"
    // fashion, i.e. when the entire spreadsheet data is not known in adavance
    // at the start of writing the file.
    // But it can be used in all other situations. And hence, it is used.
    // So this is the most common cell type, actually.
    //
    // Example:
    //
    // <c r="A3" t="s">
    //   <v>3</v>
    // </c>
    //
    case "s":
      if (!v) {
        return "VALUE_MISSING";
      }
      var sharedStringIndex = Number(v);
      if (isNaN(sharedStringIndex) || sharedStrings[sharedStringIndex] === void 0) {
        return "VALUE_INVALID";
      }
      return ["s", sharedStrings[sharedStringIndex]];
    // Boolean (TRUE/FALSE) values are stored as either "1" or "0" in cells of type "b".
    //
    // Example:
    //
    // <c r="A1" t="b">
    //   <v>1</v>
    // </c>
    //
    case "b":
      if (!v) {
        return "VALUE_MISSING";
      }
      try {
        return ["b", parseBoolean(v)];
      } catch (error) {
        return "VALUE_INVALID";
      }
    // If cell type is "e", the `<v/>` element's text is an error code string (required).
    //
    // Example:
    //
    // <c r="A1" t="e">
    //   <f>1/0</f>
    //   <v>#DIV/0!</v>
    // </c>
    //
    case "e":
      if (!v) {
        return "VALUE_MISSING";
      }
      return ["e", v];
    // XLSX supports date cells of type "d", though it seems like it (almost?) never
    // uses type "d" for storing dates, preferring type "n" and numeric timestamp instead.
    // The value of a "d" cell is a string in "ISO 8601" format.
    //
    // Microsoft Excel uses such cells for dates and times in "Strict OpenXML" `.xlsx` files,
    // where the value has no time zone ("2023-03-15T18:00:00.000") or no date ("06:00:00.000").
    //
    // Example:
    //
    // <c r="A1" s="1" t="d">
    //   <v>
    //     2021-06-10T00:47:45.700Z
    //   </v>
    // </c>
    //
    case "d":
      if (!v) {
        return EMPTY_CELL;
      }
      var parsedDate = parseDateString(v, epoch1904);
      if (isNaN(parsedDate.valueOf())) {
        return "VALUE_INVALID";
      }
      return ["d", parsedDate.getTime()];
    // type "n" is used for numeric cells.
    //
    // An optional `s` attribute defines how this number should be formatted — 
    // it should be a zero-based index of the style (XF record) in `styles.xml`.
    //
    // Example:
    //
    // <c r="A1" s="1" t="n">
    //   <v>123.45</v>
    // </c>
    //
    case "n":
      if (!v) {
        return EMPTY_CELL;
      }
      if (s) {
        var styleId = Number(s);
        if (isNaN(styleId) || styles[styleId] === void 0) {
          return "FORMAT_INVALID";
        }
        if (isDateFormatStyle(styles[styleId], defaultDateFormat, dateTemplateParser, dateFormatDetectionCache)) {
          var timestamp = Number(v);
          if (isNaN(timestamp)) {
            return "VALUE_INVALID";
          }
          return ["d", convertXlsxDateSerialNumberToNumericTimestamp(timestamp, epoch1904)];
        }
      }
      if (parseNumberCustom) {
        return ["n", v];
      }
      var number = Number(v);
      if (isNaN(number)) {
        return "VALUE_INVALID";
      }
      return ["n", number];
    default:
      return "TYPE_INVALID";
  }
}

// node_modules/read-excel-file/modules/xlsx/xml/parseCellAddress.js
function parseCellAddress(cellAddress) {
  var columnNumber = 0;
  var i2 = 0;
  while (i2 < cellAddress.length) {
    var charCode = cellAddress.charCodeAt(i2);
    if (charCode >= 48 && charCode <= 57) {
      var rowNumber = Number(cellAddress.slice(i2));
      if (isNaN(rowNumber)) {
        invalidCellAddress(cellAddress);
      }
      return [
        // Row number (starting at `1`).
        rowNumber,
        // Column number (starting at `1`).
        columnNumber
      ];
    }
    columnNumber *= 26;
    columnNumber += cellAddress.charCodeAt(i2) - 64;
    i2++;
  }
  invalidCellAddress(cellAddress);
}
function invalidCellAddress(cellAddress) {
  throw new Error('<c r="'.concat(cellAddress, '">'));
}

// node_modules/read-excel-file/modules/xlsx/xml/parseSheet.js
function _slicedToArray2(r, e) {
  return _iterableToArrayLimit2(r, e) || _unsupportedIterableToArray4(r, e) || _nonIterableRest2();
}
function _nonIterableRest2() {
  throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _iterableToArrayLimit2(r, l) {
  var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r;
  if (null != t) {
    var e, n, i2, a, o = [], u = true, f = false;
    try {
      if (i2 = (t = t.call(r)).next, 0 === l) {
        if (Object(t) !== t) return;
        u = false;
      } else for (; !(u = (e = i2.call(t)).done) && (o.push(e.value), o.length !== l); u = true) ;
    } catch (r2) {
      f = true, n = r2;
    } finally {
      try {
        if (!u && null != (a = t["return"]) && (a = a.call(t), Object(a) !== a)) return;
      } finally {
        if (f) throw n;
      }
    }
    return o;
  }
}
function _createForOfIteratorHelperLoose3(r, e) {
  var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (t) return (t = t.call(r)).next.bind(t);
  if (Array.isArray(r) || (t = _unsupportedIterableToArray4(r)) || e && r && "number" == typeof r.length) {
    t && (r = t);
    var o = 0;
    return function() {
      return o >= r.length ? { done: true } : { done: false, value: r[o++] };
    };
  }
  throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _unsupportedIterableToArray4(r, a) {
  if (r) {
    if ("string" == typeof r) return _arrayLikeToArray4(r, a);
    var t = {}.toString.call(r).slice(8, -1);
    return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray4(r, a) : void 0;
  }
}
function _arrayLikeToArray4(r, a) {
  (null == a || a > r.length) && (a = r.length);
  for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  return n;
}
var EMPTY_CELL_VALUE2 = null;
function parseSheet(content, parseXml2, _ref) {
  var sharedStrings = _ref.sharedStrings, styles = _ref.styles, epoch1904 = _ref.epoch1904, dateFormatDetectionCache = _ref.dateFormatDetectionCache, options = _ref.options;
  var returnJustCellValues = !options.detailed;
  var parseCellParameters = [
    sharedStrings,
    styles,
    epoch1904,
    dateFormatDetectionCache,
    options.dateFormat,
    // defaultDateFormat
    options.smartDateParser !== false,
    // dateTemplateParser
    options.parseNumber
    // parseNumberCustom
  ];
  var rows = [];
  var errors = [];
  var state = createInitialState();
  return parseXml2(content, state, onOpenTag, onCloseTag, onText, onProgress).then(function() {
    var _state$sheetData = state.sheetData, rowCount = _state$sheetData.rowCount, columnCount = _state$sheetData.columnCount, dataRowCount = _state$sheetData.dataRowCount, dataColumnCount = _state$sheetData.dataColumnCount;
    if (dataRowCount < rowCount) {
      rows = rows.slice(0, dataRowCount);
    }
    if (dataColumnCount < columnCount) {
      var i2 = 0;
      while (i2 < rows.length) {
        if (rows[i2].length > dataColumnCount) {
          rows[i2] = rows[i2].slice(0, dataColumnCount);
        }
        i2++;
      }
    }
    var startedAt = Date.now();
    for (var _iterator2 = _createForOfIteratorHelperLoose3(rows), _step2; !(_step2 = _iterator2()).done; ) {
      var row = _step2.value;
      while (row.length < dataColumnCount) {
        row.push(returnJustCellValues ? EMPTY_CELL_VALUE2 : {
          value: EMPTY_CELL_VALUE2
        });
      }
    }
    return {
      rows,
      mergedCells: state.mergedCells
    };
  });
  function createInitialState() {
    return {
      dimension: void 0,
      sheetData: void 0,
      mergedCells: []
    };
  }
  function getRowsFromState(state2) {
    return state2.sheetData.rows;
  }
  function setRowsInState(state2, rows2) {
    state2.sheetData.rowIndexShift += state2.sheetData.rows.length - rows2.length;
    state2.sheetData.rows = rows2;
  }
  function getErrorsFromState(state2) {
    return state2.sheetData.errors;
  }
  function setErrorsInState(state2, errors2) {
    state2.sheetData.errors = errors2;
  }
  var THROW_ON_FIRST_CELL_ERROR = true;
  function throwInvalidCellError(_ref2) {
    var row = _ref2.row, column = _ref2.column, error = _ref2.error;
    throw new InvalidSpreadsheetError("<c/> at row ".concat(row, ", col ").concat(column, ": ").concat(error));
  }
  function onProgress(end) {
    if (!state.sheetData) {
      return;
    }
    var rowsRead = getRowsFromState(state);
    var errorsEncountered = getErrorsFromState(state);
    if (end) {
      rows = rows.concat(rowsRead);
      errors = errors.concat(errorsEncountered);
      if (errors.length > 0) {
        throwInvalidCellError(errors[0]);
      }
    } else {
      if (rowsRead.length > 1) {
        var finalizedRows = rowsRead.slice(0, -1);
        rows = rows.concat(finalizedRows);
        errors = errors.concat(errorsEncountered);
        setRowsInState(state, rowsRead.slice(-1));
        setErrorsInState(state, []);
      }
    }
  }
  function onOpenTag(tagName, attributes, state2) {
    if (tagName === "dimension") {
      state2.dimension = parseSheetDimensionRef(attributes.ref);
    } else if (tagName === "sheetData") {
      state2.sheetData = createInitialStateInSheetData();
    } else if (tagName === "mergeCell") {
      state2.mergedCells.push(attributes.ref.split(":").map(parseCellAddress));
    } else if (state2.sheetData) {
      onOpenTagInSheetData(tagName, attributes, state2.sheetData);
    }
  }
  function onCloseTag(tagName, state2) {
    if (state2.sheetData) {
      onCloseTagInSheetData(tagName, state2.sheetData);
    }
  }
  function onText(text, state2) {
    if (state2.sheetData) {
      onTextInSheetData(text, state2.sheetData);
    }
  }
  function getPreviousRowNumber(state2) {
    return state2.rowIndexShift + state2.rows.length;
  }
  function getCellAddress(attributes, state2) {
    if (attributes.r) {
      return parseCellAddress(attributes.r);
    }
    if (!state2.rowNumber) {
      state2.rowNumber = getPreviousRowNumber(state2) + 1;
    }
    return [
      state2.rowNumber,
      // * If the previously-encountered cell sits in the same row,
      //   then the column number is the previous cell's column number plus `1`.
      // * If the previously-encountered cell sits in a different row,
      //   then it starts a new row and so the column number is `1`.
      state2.prevCell[0] === state2.rowNumber ? state2.prevCell[1] + 1 : 1
    ];
  }
  function parseSheetDimensionRef(ref) {
    var dimensions = ref.split(":").map(parseCellAddress);
    if (dimensions.length === 1) {
      dimensions = [dimensions[0], dimensions[0]];
    }
    return dimensions;
  }
  function createInitialStateInSheetData() {
    return {
      // Current cell.
      c: void 0,
      // Current row.
      row: void 0,
      rowNumber: void 0,
      // Rows that have been read so far.
      rows: [],
      // How many rows have been removed from the start of `state.rows`
      // as part of `onProgress()` handler calls.
      rowIndexShift: 0,
      // Previous cell coordinates — row number and column number.
      // Value `[0, 0]` means a non-existing cell, i.e. there's no previous cell.
      prevCell: [0, 0],
      // Total row count.
      rowCount: 0,
      // Total column count.
      columnCount: 0,
      // Non-empty row count.
      dataRowCount: 0,
      // Non-empty column count.
      dataColumnCount: 0,
      // Cell with errors.
      errors: []
    };
  }
  function onOpenTagInSheetData(tagName, attributes, state2) {
    if (tagName === "row") {
      if (attributes.r) {
        state2.rowNumber = Number(attributes.r);
        if (isNaN(state2.rowNumber)) {
          throw new Error('<row r="'.concat(attributes.r, '">'));
        }
      }
      state2.row = [];
    } else if (tagName === "c") {
      state2.c = createInitialStateInCell();
      state2.c.attributes = attributes;
    } else if (state2.c) {
      onOpenTagInCell(tagName, attributes, state2.c);
    }
  }
  function onCloseTagInSheetData(tagName, state2) {
    if (tagName === "row") {
      if (state2.rowNumber) {
        if (state2.rowNumber <= getPreviousRowNumber(state2)) {
          throw new InvalidSpreadsheetError("Out-of-place <row/> number ".concat(state2.rowNumber, " follows <row/> number ").concat(getPreviousRowNumber(state2)));
        }
        while (state2.rowNumber > getPreviousRowNumber(state2) + 1) {
          state2.rows.push([]);
        }
      } else {
        state2.rowNumber = getPreviousRowNumber(state2) + 1;
      }
      state2.rows.push(state2.row);
      if (state2.row.length > 0) {
        state2.dataRowCount = state2.rowNumber;
      }
      if (state2.rowNumber > state2.rowCount) {
        state2.rowCount = state2.rowNumber;
      }
      state2.row = void 0;
      state2.rowNumber = void 0;
    } else if (tagName === "c") {
      var cell = parseCellFromXmlData(state2.c, state2);
      if (cell.row < state2.prevCell[0] || cell.row === state2.prevCell[0] && cell.column <= state2.prevCell[1]) {
        throw new InvalidSpreadsheetError("Out-of-place <c/> at row ".concat(cell.row, " col ").concat(cell.column, " follows <c/> at row ").concat(state2.prevCell[0], " col ").concat(state2.prevCell[1]));
      }
      state2.prevCell[0] = cell.row;
      state2.prevCell[1] = cell.column;
      if (!state2.rowNumber) {
        state2.rowNumber = cell.row;
      }
      if (cell.error) {
        if (THROW_ON_FIRST_CELL_ERROR) {
          throwInvalidCellError(cell);
        }
        state2.errors.push(cell);
      } else if (cell.value !== EMPTY_CELL_VALUE2) {
        while (cell.column > state2.row.length + 1) {
          state2.row.push(returnJustCellValues ? EMPTY_CELL_VALUE2 : {
            value: EMPTY_CELL_VALUE2
          });
        }
        state2.row.push(returnJustCellValues ? cell.value : cell.props);
        if (cell.column > state2.dataColumnCount) {
          state2.dataColumnCount = cell.column;
        }
      }
      if (cell.column > state2.columnCount) {
        state2.columnCount = cell.column;
      }
      state2.c = void 0;
    } else if (state2.c) {
      onCloseTagInCell(tagName, state2.c);
    }
  }
  function onTextInSheetData(text, state2) {
    if (state2.c) {
      onTextInCell(text, state2.c);
    }
  }
  function parseCellFromXmlData(_ref3, state2) {
    var attributes = _ref3.attributes, inlineString = _ref3.inlineString, vText = _ref3.vText, fText = _ref3.fText;
    var _getCellAddress = getCellAddress(attributes, state2), _getCellAddress2 = _slicedToArray2(_getCellAddress, 2), row = _getCellAddress2[0], column = _getCellAddress2[1];
    var errorOrTypeAndValue = parseCellAndTrimValue(attributes.t, attributes.s, vText, inlineString, parseCellParameters, options.trim !== false);
    if (typeof errorOrTypeAndValue === "string") {
      return {
        row,
        column,
        error: errorOrTypeAndValue
        // // Report the "raw" unparsed value of the cell for potential debugging.
        // // Also report the cell type and the format in case of a numeric value.
        // //
        // // For "inline string" cells, the value should actually be the `inlineString` argument
        // // rather than `vText` argument, but the only case when it could throw an error
        // // when parsing an "inline string" cell is `VALUE_MISSING` which means that
        // // `inlineString` argument is `undefined`, same as `vText` argument in this case,
        // // so the resulting `value` property is correct anyway.
        // //
        // value: vText,
        // type: attributes.t,
        // formatId: attributes.s
      };
    }
    var cell = {
      row,
      column,
      value: parseCellValue(errorOrTypeAndValue[1], errorOrTypeAndValue[0])
    };
    if (!returnJustCellValues) {
      cell.props = getDetailedCellProperties(attributes.t, attributes.s, fText, parseCellParameters);
      cell.props.value = cell.value;
    }
    return cell;
  }
  function getDetailedCellProperties(t, s, fText, parseCellParameters2) {
    var cellProperties = {};
    if (s) {
      var styleId = Number(s);
      if (!isNaN(styleId)) {
        var _parseCellParameters = _slicedToArray2(parseCellParameters2, 2), _sharedStrings = _parseCellParameters[0], _styles = _parseCellParameters[1];
        if (_styles[styleId]) {
          var numberFormat = _styles[styleId].numberFormat;
          if (!numberFormat) {
            cellProperties.formatId = 0;
          } else if (numberFormat.id < 164 && !numberFormat.template) {
            cellProperties.formatId = numberFormat.id;
          } else {
            cellProperties.format = numberFormat.template;
          }
        }
      }
    }
    if (fText) {
      cellProperties.formula = fText;
    }
    return cellProperties;
  }
  function parseCellAndTrimValue(t, s, v, inlineString, parameters, trimStrings) {
    var errorOrTypeAndValue = parseCellWithRepairAbility(t, s, v, inlineString, parameters);
    if (Array.isArray(errorOrTypeAndValue) && errorOrTypeAndValue[0] === "s") {
      if (trimStrings) {
        errorOrTypeAndValue[1] = errorOrTypeAndValue[1].trim();
      }
      if (errorOrTypeAndValue[1] === "") {
        return EMPTY_CELL;
      }
    }
    return errorOrTypeAndValue;
  }
  function parseCellWithRepairAbility(t, s, v, inlineString, parameters) {
    var errorOrTypeAndValue = parseCell(t, s, v, inlineString, parameters);
    if (errorOrTypeAndValue === "VALUE_MISSING") {
      switch (t || "n") {
        // * If the cell is defined by a formula.
        // * Or contains an inline string.
        // * Or contains a shared string.
        // * Or contains a boolean value.
        case "str":
        case "inlineStr":
        case "s":
        case "b":
          return EMPTY_CELL;
      }
    }
    if (t === "e") {
      return EMPTY_CELL;
    }
    return errorOrTypeAndValue;
  }
  function parseCellValue(value, type) {
    if (type === "n") {
      if (options.parseNumber) {
        return options.parseNumber(value);
      }
      return value;
    } else if (type === "d") {
      return new Date(value);
    } else {
      return value;
    }
  }
  function createInitialStateInCell() {
    return {
      v: false,
      f: false,
      is: false,
      t: false,
      r: false,
      rPh: false,
      vText: void 0,
      fText: void 0,
      inlineString: void 0,
      attributes: void 0
    };
  }
  function onOpenTagInCell(tagName, attributes, state2) {
    if (tagName === "v") {
      state2.v = true;
      state2.vText = "";
    } else if (tagName === "f") {
      state2.f = true;
      state2.fText = "";
    } else if (tagName === "is") {
      state2.is = true;
      state2.inlineString = "";
    } else if (tagName === "t") {
      state2.t = true;
    } else if (tagName === "r") {
      state2.r = true;
    } else if (tagName === "rPh") {
      state2.rPh = true;
    }
  }
  function onCloseTagInCell(tagName, state2) {
    if (tagName === "v") {
      state2.v = false;
      if (state2.attributes.t === "str") {
        state2.vText = unescapeString(state2.vText);
      }
    } else if (tagName === "f") {
      state2.f = false;
      state2.fText = unescapeString(state2.fText);
    } else if (tagName === "is") {
      state2.is = false;
      state2.inlineString = unescapeString(state2.inlineString);
    } else if (tagName === "t") {
      state2.t = false;
    } else if (tagName === "r") {
      state2.r = false;
    } else if (tagName === "rPh") {
      state2.rPh = false;
    }
  }
  function onTextInCell(text, state2) {
    if (state2.v) {
      state2.vText += text;
    } else if (state2.f) {
      state2.fText += text;
    } else if (state2.is) {
      if (state2.rPh) {
      } else if (state2.t) {
        state2.inlineString += text;
      }
    }
  }
  function getSheetDimensions(cells) {
    var minRow = cells.length === 0 ? 0 : 1;
    var minCol = cells.length === 0 ? 0 : 1;
    var maxRow = 0;
    var maxCol = 0;
    for (var _iterator2 = _createForOfIteratorHelperLoose3(cells), _step2; !(_step2 = _iterator2()).done; ) {
      var cell = _step2.value;
      if (maxRow < cell.row) {
        maxRow = cell.row;
      }
      if (maxCol < cell.column) {
        maxCol = cell.column;
      }
    }
    return [[minRow, minCol], [maxRow, maxCol]];
  }
}

// node_modules/read-excel-file/modules/utility/convertValuesFromUint8ArraysToStrings.js
function convertValuesFromUint8ArraysToStrings(entries) {
  checkpoint("convert files to strings");
  var convertedEntries = {};
  for (var _i = 0, _Object$keys = Object.keys(entries); _i < _Object$keys.length; _i++) {
    var key = _Object$keys[_i];
    convertedEntries[key] = strFromU82(entries[key]);
  }
  return convertedEntries;
}
function strFromU82(data) {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder().decode(data);
  } else {
    return strFromU8(data);
  }
}

// node_modules/read-excel-file/modules/utility/isPromise.js
function _typeof6(o) {
  "@babel/helpers - typeof";
  return _typeof6 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof6(o);
}
function isPromise(anything) {
  return _typeof6(anything) === "object" && typeof anything.then === "function";
}

// node_modules/read-excel-file/modules/xlsx/error/SheetNotFoundError.js
function _typeof7(o) {
  "@babel/helpers - typeof";
  return _typeof7 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof7(o);
}
function _defineProperties4(e, r) {
  for (var t = 0; t < r.length; t++) {
    var o = r[t];
    o.enumerable = o.enumerable || false, o.configurable = true, "value" in o && (o.writable = true), Object.defineProperty(e, _toPropertyKey5(o.key), o);
  }
}
function _createClass4(e, r, t) {
  return r && _defineProperties4(e.prototype, r), t && _defineProperties4(e, t), Object.defineProperty(e, "prototype", { writable: false }), e;
}
function _toPropertyKey5(t) {
  var i2 = _toPrimitive5(t, "string");
  return "symbol" == _typeof7(i2) ? i2 : i2 + "";
}
function _toPrimitive5(t, e) {
  if ("object" != _typeof7(t) && "function" != typeof t || !t) return t;
  for (var i2, o, r = _toPrimitive5.call, n = "undefined" != typeof Symbol && null != (i2 = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--; ) if ((n || "function" == typeof (i2 = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof7(o = n ? r.call(i2, t, e || "default") : r.call(i2, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
function _classCallCheck4(a, o) {
  if (!{}.isPrototypeOf.call(o.prototype, a)) throw new TypeError("Cannot call a class as a function");
}
function _callSuper4(t, o, e) {
  return o = _getPrototypeOf4(o), _possibleConstructorReturn4(t, _isNativeReflectConstruct4() ? Reflect.construct(o, e || [], _getPrototypeOf4(t).constructor) : o.apply(t, e));
}
function _possibleConstructorReturn4(t, e) {
  if (e && ("object" == _typeof7(e) || "function" == typeof e)) return e;
  if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined");
  return _assertThisInitialized4(t);
}
function _assertThisInitialized4(e) {
  if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
  return e;
}
function _inherits4(t, e) {
  if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function");
  t.prototype = Object.create(e && e.prototype, { constructor: { value: t, writable: true, configurable: true } }), Object.defineProperty(t, "prototype", { writable: false }), e && _setPrototypeOf4(t, e);
}
function _wrapNativeSuper4(t) {
  var r = "function" == typeof Map ? /* @__PURE__ */ new Map() : void 0;
  return _wrapNativeSuper4 = function _wrapNativeSuper5(t2) {
    if (null === t2 || !_isNativeFunction4(t2)) return t2;
    if ("function" != typeof t2) throw new TypeError("Super expression must either be null or a function");
    if (void 0 !== r) {
      if (r.has(t2)) return r.get(t2);
      r.set(t2, Wrapper);
    }
    function Wrapper() {
      return _construct4(t2, arguments, _getPrototypeOf4(this).constructor);
    }
    return Wrapper.prototype = Object.create(t2.prototype, { constructor: { value: Wrapper, enumerable: false, writable: true, configurable: true } }), _setPrototypeOf4(Wrapper, t2);
  }, _wrapNativeSuper4(t);
}
function _construct4(t, e, r) {
  if (_isNativeReflectConstruct4()) return Reflect.construct.apply(null, arguments);
  var o = [null];
  o.push.apply(o, e);
  var p = new (t.bind.apply(t, o))();
  return r && _setPrototypeOf4(p, r.prototype), p;
}
function _isNativeReflectConstruct4() {
  try {
    var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {
    }));
  } catch (t2) {
  }
  return (_isNativeReflectConstruct4 = function _isNativeReflectConstruct5() {
    return !!t;
  })();
}
function _isNativeFunction4(t) {
  try {
    return -1 !== Function.toString.call(t).indexOf("[native code]");
  } catch (n) {
    return "function" == typeof t;
  }
}
function _setPrototypeOf4(t, e) {
  return _setPrototypeOf4 = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t2, e2) {
    return t2.__proto__ = e2, t2;
  }, _setPrototypeOf4(t, e);
}
function _getPrototypeOf4(t) {
  return _getPrototypeOf4 = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t2) {
    return t2.__proto__ || Object.getPrototypeOf(t2);
  }, _getPrototypeOf4(t);
}
var SheetNotFoundError = /* @__PURE__ */ (function(_Error) {
  function SheetNotFoundError2(sheet, sheets) {
    var _this;
    _classCallCheck4(this, SheetNotFoundError2);
    _this = _callSuper4(this, SheetNotFoundError2, ["Sheet not found: ".concat(typeof sheet === "number" ? sheet + ". Sheet count: " + sheets.length : sheet + ". Available sheets: " + sheets.join(", "))]);
    _this.name = "SheetNotFoundError";
    _this.sheet = sheet;
    _this.sheets = sheets;
    return _this;
  }
  _inherits4(SheetNotFoundError2, _Error);
  return _createClass4(SheetNotFoundError2);
})(/* @__PURE__ */ _wrapNativeSuper4(Error));

// node_modules/read-excel-file/modules/xlsx/parseSpreadsheetContents.js
function _typeof8(o) {
  "@babel/helpers - typeof";
  return _typeof8 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof8(o);
}
function _createForOfIteratorHelperLoose4(r, e) {
  var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (t) return (t = t.call(r)).next.bind(t);
  if (Array.isArray(r) || (t = _unsupportedIterableToArray5(r)) || e && r && "number" == typeof r.length) {
    t && (r = t);
    var o = 0;
    return function() {
      return o >= r.length ? { done: true } : { done: false, value: r[o++] };
    };
  }
  throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _unsupportedIterableToArray5(r, a) {
  if (r) {
    if ("string" == typeof r) return _arrayLikeToArray5(r, a);
    var t = {}.toString.call(r).slice(8, -1);
    return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray5(r, a) : void 0;
  }
}
function _arrayLikeToArray5(r, a) {
  (null == a || a > r.length) && (a = r.length);
  for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  return n;
}
function ownKeys2(e, r) {
  var t = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var o = Object.getOwnPropertySymbols(e);
    r && (o = o.filter(function(r2) {
      return Object.getOwnPropertyDescriptor(e, r2).enumerable;
    })), t.push.apply(t, o);
  }
  return t;
}
function _objectSpread2(e) {
  for (var r = 1; r < arguments.length; r++) {
    var t = null != arguments[r] ? arguments[r] : {};
    r % 2 ? ownKeys2(Object(t), true).forEach(function(r2) {
      _defineProperty2(e, r2, t[r2]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys2(Object(t)).forEach(function(r2) {
      Object.defineProperty(e, r2, Object.getOwnPropertyDescriptor(t, r2));
    });
  }
  return e;
}
function _defineProperty2(e, r, t) {
  return (r = _toPropertyKey6(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey6(t) {
  var i2 = _toPrimitive6(t, "string");
  return "symbol" == _typeof8(i2) ? i2 : i2 + "";
}
function _toPrimitive6(t, e) {
  if ("object" != _typeof8(t) && "function" != typeof t || !t) return t;
  for (var i2, o, r = _toPrimitive6.call, n = "undefined" != typeof Symbol && null != (i2 = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--; ) if ((n || "function" == typeof (i2 = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof8(o = n ? r.call(i2, t, e || "default") : r.call(i2, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
function parseSpreadsheetContents(parseXml2, contents_) {
  var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
  var contents = convertValuesFromUint8ArraysToStrings(contents_);
  checkpoint("parse spreadsheet info and file paths");
  return readFiles(getXmlFilesAtFixedPaths(), contents, parseXml2).then(function(_ref) {
    var summary = _ref.summary, filePaths = _ref.filePaths;
    checkpoint('parse "shared strings" and "styles"');
    return readFiles(getXmlFilesAtNonFixedPaths(filePaths), contents, parseXml2).then(function(_ref2) {
      var sharedStrings = _ref2.sharedStrings, styles = _ref2.styles;
      var sheetRelationIdsToRead = options.sheets ? options.sheets.map(function(sheet) {
        return getSheetRelationId(sheet, summary.sheets);
      }) : summary.sheets.map(function(_) {
        return _.relationId;
      });
      checkpoint("parse sheet".concat(sheetRelationIdsToRead.length === 1 ? "" : "s", " data"));
      var dateFormatDetectionCache = [];
      return readFiles(getSheetDataXmlFiles(filePaths, sheetRelationIdsToRead, {
        sharedStrings,
        styles,
        epoch1904: summary.epoch1904,
        dateFormatDetectionCache,
        options
      }), contents, parseXml2).then(function(sheetsData) {
        checkpoint("end");
        return sheetRelationIdsToRead.map(function(sheetRelationId) {
          var sheet = getSheetNameByRelationId(sheetRelationId, summary.sheets);
          return options.detailed ? {
            sheet,
            cells: sheetsData[sheetRelationId].rows,
            mergedCells: sheetsData[sheetRelationId].mergedCells
          } : {
            sheet,
            data: sheetsData[sheetRelationId].rows
          };
        });
      });
    });
  });
}
function parseSpreadsheetContentsInWorker(createWorkerFunction2, parseXml2, contents, options) {
  if (!(options && options.parseNumber)) {
    options = _objectSpread2(_objectSpread2({}, options), {}, {
      parseNumber: null
    });
  }
  return parseSpreadsheetContents(parseXml2, contents, options);
}
function getSheetRelationId(sheet, sheets) {
  if (typeof sheet === "string") {
    for (var _iterator2 = _createForOfIteratorHelperLoose4(sheets), _step2; !(_step2 = _iterator2()).done; ) {
      var _sheet = _step2.value;
      if (_sheet.name === sheet) {
        return _sheet.relationId;
      }
    }
  } else {
    if (sheet <= sheets.length) {
      return sheets[sheet - 1].relationId;
    }
  }
  throw new SheetNotFoundError(sheet, sheets.map(function(_) {
    return _.name;
  }));
}
function getSheetNameByRelationId(sheetRelationId, sheets) {
  for (var _iterator2 = _createForOfIteratorHelperLoose4(sheets), _step2; !(_step2 = _iterator2()).done; ) {
    var sheet = _step2.value;
    if (sheet.relationId === sheetRelationId) {
      return sheet.name;
    }
  }
  throw new Error("Sheet relation ID not found: ".concat(sheetRelationId));
}
function getXmlFilesAtFixedPaths() {
  return {
    // Read the paths to certain files inside the `.xlsx` file, which is itself just a `.zip` archive.
    // These paths aren't standardized between different spreadsheet editors.
    // https://github.com/tidyverse/readxl/issues/104
    "xl/_rels/workbook.xml.rels": {
      name: "filePaths",
      parse: parseFilePaths
    },
    // General info on the spreadsheet.
    "xl/workbook.xml": {
      name: "summary",
      parse: parseSummary
    }
  };
}
function getXmlFilesAtNonFixedPaths(filePaths) {
  return _defineProperty2(_defineProperty2({}, filePaths.sharedStrings || "xl/sharedStrings.xml", {
    name: "sharedStrings",
    // `parseSharedStrings()` returns a `Promise`.
    parse: parseSharedStrings,
    // It seems that "sharedStrings.xml" is not required to exist.
    // For example, that could be the case when a spreadsheet doesn't contain any strings.
    // https://github.com/catamphetamine/read-excel-file/issues/85
    fallback: Promise.resolve([])
  }), filePaths.styles || "xl/styles.xml", {
    name: "styles",
    parse: parseStyles,
    fallback: {}
  });
}
function getSheetDataXmlFiles(filePaths, sheetRelationIdsToRead, sheetDataParserParameters) {
  var i2 = 0;
  for (var _iterator3 = _createForOfIteratorHelperLoose4(sheetRelationIdsToRead), _step3; !(_step3 = _iterator3()).done; ) {
    var sheetRelationId = _step3.value;
    if (!filePaths.sheets[sheetRelationId]) {
      throw new InvalidSpreadsheetError("Sheet ".concat(i2 + 1, " file path not found"));
    }
    i2++;
  }
  return sheetRelationIdsToRead.reduce(function(filesInfo, sheetRelationId2) {
    return _objectSpread2(_objectSpread2({}, filesInfo), {}, _defineProperty2({}, filePaths.sheets[sheetRelationId2], {
      name: sheetRelationId2,
      // `parseSheet()` returns a `Promise`.
      parse: function parse(content, parseXml2) {
        return parseSheet(content, parseXml2, sheetDataParserParameters);
      }
    }));
  }, {});
}
function readFiles(filesInfo, contents, parseXml2) {
  var results = /* @__PURE__ */ Object.create(null);
  var _loop = function _loop3() {
    var filePath = _Object$keys[_i];
    var fileInfo = filesInfo[filePath];
    results[fileInfo.name] = contents[filePath] === void 0 ? fileInfo.fallback === void 0 ? (function() {
      throw new InvalidSpreadsheetError("File not found: ".concat(filePath));
    })() : fileInfo.fallback : fileInfo.parse(contents[filePath], parseXml2);
  };
  for (var _i = 0, _Object$keys = Object.keys(filesInfo); _i < _Object$keys.length; _i++) {
    _loop();
  }
  var promises = [];
  var _loop2 = function _loop22() {
    var name = _Object$keys2[_i2];
    if (isPromise(results[name])) {
      promises.push(results[name].then(function(result) {
        results[name] = result;
      }));
    }
  };
  for (var _i2 = 0, _Object$keys2 = Object.keys(results); _i2 < _Object$keys2.length; _i2++) {
    _loop2();
  }
  if (promises.length > 0) {
    return Promise.all(promises).then(function() {
      return results;
    });
  }
  return results;
}

// node_modules/read-excel-file/modules/export/readXlsxFileUniversalSingleThread.js
var createWorkerFunction = void 0;
function readXlsxFile(input, options) {
  return unpackXlsxFile(input).then(function(contents) {
    return parseSpreadsheetContentsInWorker(createWorkerFunction, parseXml, contents, options);
  });
}

// src/sheet.js
var FileProblem = class extends Error {
};
var fmtDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
function cellText(v) {
  if (v === null || v === void 0) return "";
  if (v instanceof Date) return isNaN(v) ? "" : fmtDate(v);
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") return Number.isInteger(v) ? v.toFixed(0) : String(+v.toPrecision(15));
  return String(v).trim();
}
function parseCsv(text) {
  text = text.replace(/^\ufeff/, "");
  const first = text.slice(0, (text + "\n").indexOf("\n"));
  const sep = [",", ";", "	"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i2 = 0; i2 < text.length; i2++) {
    const c = text[i2];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i2 + 1] === '"') {
        cell += '"';
        i2++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i2 + 1] === "\n") i2++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
async function readSheets(buffer, name) {
  const b = new Uint8Array(buffer, 0, Math.min(8, buffer.byteLength));
  if (b[0] === 208 && b[1] === 207)
    throw new FileProblem("This Excel file is password-protected or in the old .xls format. In Excel, save a copy as .xlsx without a password, open that copy here, then delete it.");
  let sheets;
  if (b[0] === 80 && b[1] === 75) {
    try {
      sheets = await readXlsxFile(new Blob([buffer]));
    } catch {
      throw new FileProblem("This Excel file could not be read. Try saving it again as .xlsx.");
    }
  } else if (/\.csv$/i.test(name)) sheets = [{ sheet: name, data: parseCsv(new TextDecoder().decode(buffer)) }];
  else throw new FileProblem("Choose an Excel file (.xlsx), a .csv file, or an encrypted copy saved by this app.");
  sheets = sheets.map((s) => ({ name: s.sheet, rows: s.data.map((r) => r.map(cellText)) })).filter((s) => s.rows.filter((r) => r.some(Boolean)).length > 1);
  if (!sheets.length) throw new FileProblem("No client rows were found in this file.");
  return sheets;
}
var NAME = /\b(name|nama)\b/i;
var PHONE = /phone|mobile|\btel|\bhp\b|h\/p|telefon|contact|whatsapp/i;
var SECRET = /account|akaun|\bacc\b|passport|pasport|salary|gaji|income|pendapatan|password|\bpin\b|card|\bkad\b|\bbank|\bic\b|nric|mykad|\bid\b/i;
function analyse(sheet) {
  const width = Math.max(...sheet.rows.map((r) => r.length));
  const grid = sheet.rows.map((r) => Array.from({ length: width }, (_, i2) => r[i2] ?? ""));
  let idCol = -1, best = 0;
  for (let c = 0; c < width; c++) {
    const n = grid.filter((r) => parseId(r[c]).ok).length;
    if (n > best) {
      best = n;
      idCol = c;
    }
  }
  let head = idCol < 0 ? grid.findIndex((r) => r.filter(Boolean).length > 1) : grid.findIndex((r) => parseId(r[idCol]).ok) - 1;
  if (idCol >= 0) {
    for (let i2 = head; i2 >= 0; i2--) if (grid[i2].some((v) => NAME.test(v))) {
      head = i2;
      break;
    }
  }
  while (head > 0 && !grid[head].some(Boolean)) head--;
  const seen = {};
  const columns = Array.from({ length: width }, (_, i2) => {
    let name2 = head >= 0 && grid[head][i2] || `Column ${i2 + 1}`;
    seen[name2] = (seen[name2] || 0) + 1;
    if (seen[name2] > 1) name2 += ` (${seen[name2]})`;
    return { name: name2, mode: i2 === idCol || SECRET.test(name2) ? "mask" : "show" };
  });
  const rows = grid.slice(head + 1).filter((r) => r.some(Boolean));
  const used = columns.map((c, i2) => head >= 0 && !!grid[head][i2] || rows.some((r) => r[i2]));
  const keep = columns.map((_, i2) => i2).filter((i2) => used[i2]);
  const cols = keep.map((i2) => columns[i2]);
  let name = cols.findIndex((c) => NAME.test(c.name));
  if (name < 0) name = keep.findIndex((i2) => i2 !== idCol && rows.filter((r) => /[a-z]{2}/i.test(r[i2])).length > rows.length / 2);
  return {
    columns: cols,
    rows: rows.map((r) => keep.map((i2) => r[i2])),
    map: { id: keep.indexOf(idCol), name, phone: cols.findIndex((c) => PHONE.test(c.name) && !NAME.test(c.name)) }
  };
}

// node_modules/hash-wasm/dist/index.esm.js
/*!
 * hash-wasm (https://www.npmjs.com/package/hash-wasm)
 * (c) Dani Biro
 * @license MIT
 */
function __awaiter(thisArg, _arguments, P, generator) {
  function adopt(value) {
    return value instanceof P ? value : new P(function(resolve) {
      resolve(value);
    });
  }
  return new (P || (P = Promise))(function(resolve, reject) {
    function fulfilled(value) {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    }
    function rejected(value) {
      try {
        step(generator["throw"](value));
      } catch (e) {
        reject(e);
      }
    }
    function step(result) {
      result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    step((generator = generator.apply(thisArg, _arguments || [])).next());
  });
}
var Mutex = class {
  constructor() {
    this.mutex = Promise.resolve();
  }
  lock() {
    let begin = () => {
    };
    this.mutex = this.mutex.then(() => new Promise(begin));
    return new Promise((res) => {
      begin = res;
    });
  }
  dispatch(fn) {
    return __awaiter(this, void 0, void 0, function* () {
      const unlock = yield this.lock();
      try {
        return yield Promise.resolve(fn());
      } finally {
        unlock();
      }
    });
  }
};
var _a2;
function getGlobal() {
  if (typeof globalThis !== "undefined")
    return globalThis;
  if (typeof self !== "undefined")
    return self;
  if (typeof window !== "undefined")
    return window;
  return global;
}
var globalObject = getGlobal();
var nodeBuffer = (_a2 = globalObject.Buffer) !== null && _a2 !== void 0 ? _a2 : null;
var textEncoder = globalObject.TextEncoder ? new globalObject.TextEncoder() : null;
function hexCharCodesToInt(a, b) {
  return (a & 15) + (a >> 6 | a >> 3 & 8) << 4 | (b & 15) + (b >> 6 | b >> 3 & 8);
}
function writeHexToUInt8(buf, str) {
  const size = str.length >> 1;
  for (let i2 = 0; i2 < size; i2++) {
    const index = i2 << 1;
    buf[i2] = hexCharCodesToInt(str.charCodeAt(index), str.charCodeAt(index + 1));
  }
}
function hexStringEqualsUInt8(str, buf) {
  if (str.length !== buf.length * 2) {
    return false;
  }
  for (let i2 = 0; i2 < buf.length; i2++) {
    const strIndex = i2 << 1;
    if (buf[i2] !== hexCharCodesToInt(str.charCodeAt(strIndex), str.charCodeAt(strIndex + 1))) {
      return false;
    }
  }
  return true;
}
var alpha = "a".charCodeAt(0) - 10;
var digit = "0".charCodeAt(0);
function getDigestHex(tmpBuffer, input, hashLength) {
  let p = 0;
  for (let i2 = 0; i2 < hashLength; i2++) {
    let nibble = input[i2] >>> 4;
    tmpBuffer[p++] = nibble > 9 ? nibble + alpha : nibble + digit;
    nibble = input[i2] & 15;
    tmpBuffer[p++] = nibble > 9 ? nibble + alpha : nibble + digit;
  }
  return String.fromCharCode.apply(null, tmpBuffer);
}
var getUInt8Buffer = nodeBuffer !== null ? (data) => {
  if (typeof data === "string") {
    const buf = nodeBuffer.from(data, "utf8");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
  }
  if (nodeBuffer.isBuffer(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.length);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new Error("Invalid data type!");
} : (data) => {
  if (typeof data === "string") {
    return textEncoder.encode(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new Error("Invalid data type!");
};
var base64Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var base64Lookup = new Uint8Array(256);
for (let i2 = 0; i2 < base64Chars.length; i2++) {
  base64Lookup[base64Chars.charCodeAt(i2)] = i2;
}
function encodeBase64(data, pad = true) {
  const len = data.length;
  const extraBytes = len % 3;
  const parts = [];
  const len2 = len - extraBytes;
  for (let i2 = 0; i2 < len2; i2 += 3) {
    const tmp = (data[i2] << 16 & 16711680) + (data[i2 + 1] << 8 & 65280) + (data[i2 + 2] & 255);
    const triplet = base64Chars.charAt(tmp >> 18 & 63) + base64Chars.charAt(tmp >> 12 & 63) + base64Chars.charAt(tmp >> 6 & 63) + base64Chars.charAt(tmp & 63);
    parts.push(triplet);
  }
  if (extraBytes === 1) {
    const tmp = data[len - 1];
    const a = base64Chars.charAt(tmp >> 2);
    const b = base64Chars.charAt(tmp << 4 & 63);
    parts.push(`${a}${b}`);
    if (pad) {
      parts.push("==");
    }
  } else if (extraBytes === 2) {
    const tmp = (data[len - 2] << 8) + data[len - 1];
    const a = base64Chars.charAt(tmp >> 10);
    const b = base64Chars.charAt(tmp >> 4 & 63);
    const c = base64Chars.charAt(tmp << 2 & 63);
    parts.push(`${a}${b}${c}`);
    if (pad) {
      parts.push("=");
    }
  }
  return parts.join("");
}
function getDecodeBase64Length(data) {
  let bufferLength = Math.floor(data.length * 0.75);
  const len = data.length;
  if (data[len - 1] === "=") {
    bufferLength -= 1;
    if (data[len - 2] === "=") {
      bufferLength -= 1;
    }
  }
  return bufferLength;
}
function decodeBase64(data) {
  const bufferLength = getDecodeBase64Length(data);
  const len = data.length;
  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i2 = 0; i2 < len; i2 += 4) {
    const encoded1 = base64Lookup[data.charCodeAt(i2)];
    const encoded2 = base64Lookup[data.charCodeAt(i2 + 1)];
    const encoded3 = base64Lookup[data.charCodeAt(i2 + 2)];
    const encoded4 = base64Lookup[data.charCodeAt(i2 + 3)];
    bytes[p] = encoded1 << 2 | encoded2 >> 4;
    p += 1;
    bytes[p] = (encoded2 & 15) << 4 | encoded3 >> 2;
    p += 1;
    bytes[p] = (encoded3 & 3) << 6 | encoded4 & 63;
    p += 1;
  }
  return bytes;
}
var MAX_HEAP = 16 * 1024;
var WASM_FUNC_HASH_LENGTH = 4;
var wasmMutex = new Mutex();
var wasmModuleCache = /* @__PURE__ */ new Map();
function WASMInterface(binary, hashLength) {
  return __awaiter(this, void 0, void 0, function* () {
    let wasmInstance = null;
    let memoryView = null;
    let initialized = false;
    if (typeof WebAssembly === "undefined") {
      throw new Error("WebAssembly is not supported in this environment!");
    }
    const writeMemory = (data, offset = 0) => {
      memoryView.set(data, offset);
    };
    const getMemory = () => memoryView;
    const getExports = () => wasmInstance.exports;
    const setMemorySize = (totalSize) => {
      wasmInstance.exports.Hash_SetMemorySize(totalSize);
      const arrayOffset = wasmInstance.exports.Hash_GetBuffer();
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      memoryView = new Uint8Array(memoryBuffer, arrayOffset, totalSize);
    };
    const getStateSize = () => {
      const view = new DataView(wasmInstance.exports.memory.buffer);
      const stateSize = view.getUint32(wasmInstance.exports.STATE_SIZE, true);
      return stateSize;
    };
    const loadWASMPromise = wasmMutex.dispatch(() => __awaiter(this, void 0, void 0, function* () {
      if (!wasmModuleCache.has(binary.name)) {
        const asm = decodeBase64(binary.data);
        const promise = WebAssembly.compile(asm.buffer);
        wasmModuleCache.set(binary.name, promise);
      }
      const module = yield wasmModuleCache.get(binary.name);
      wasmInstance = yield WebAssembly.instantiate(module, {
        // env: {
        //   emscripten_memcpy_big: (dest, src, num) => {
        //     const memoryBuffer = wasmInstance.exports.memory.buffer;
        //     const memView = new Uint8Array(memoryBuffer, 0);
        //     memView.set(memView.subarray(src, src + num), dest);
        //   },
        //   print_memory: (offset, len) => {
        //     const memoryBuffer = wasmInstance.exports.memory.buffer;
        //     const memView = new Uint8Array(memoryBuffer, 0);
        //     console.log('print_int32', memView.subarray(offset, offset + len));
        //   },
        // },
      });
    }));
    const setupInterface = () => __awaiter(this, void 0, void 0, function* () {
      if (!wasmInstance) {
        yield loadWASMPromise;
      }
      const arrayOffset = wasmInstance.exports.Hash_GetBuffer();
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      memoryView = new Uint8Array(memoryBuffer, arrayOffset, MAX_HEAP);
    });
    const init = (bits2 = null) => {
      initialized = true;
      wasmInstance.exports.Hash_Init(bits2);
    };
    const updateUInt8Array = (data) => {
      let read = 0;
      while (read < data.length) {
        const chunk = data.subarray(read, read + MAX_HEAP);
        read += chunk.length;
        memoryView.set(chunk);
        wasmInstance.exports.Hash_Update(chunk.length);
      }
    };
    const update = (data) => {
      if (!initialized) {
        throw new Error("update() called before init()");
      }
      const Uint8Buffer = getUInt8Buffer(data);
      updateUInt8Array(Uint8Buffer);
    };
    const digestChars = new Uint8Array(hashLength * 2);
    const digest = (outputType, padding = null) => {
      if (!initialized) {
        throw new Error("digest() called before init()");
      }
      initialized = false;
      wasmInstance.exports.Hash_Final(padding);
      if (outputType === "binary") {
        return memoryView.slice(0, hashLength);
      }
      return getDigestHex(digestChars, memoryView, hashLength);
    };
    const save = () => {
      if (!initialized) {
        throw new Error("save() can only be called after init() and before digest()");
      }
      const stateOffset = wasmInstance.exports.Hash_GetState();
      const stateLength = getStateSize();
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      const internalState = new Uint8Array(memoryBuffer, stateOffset, stateLength);
      const prefixedState = new Uint8Array(WASM_FUNC_HASH_LENGTH + stateLength);
      writeHexToUInt8(prefixedState, binary.hash);
      prefixedState.set(internalState, WASM_FUNC_HASH_LENGTH);
      return prefixedState;
    };
    const load = (state) => {
      if (!(state instanceof Uint8Array)) {
        throw new Error("load() expects an Uint8Array generated by save()");
      }
      const stateOffset = wasmInstance.exports.Hash_GetState();
      const stateLength = getStateSize();
      const overallLength = WASM_FUNC_HASH_LENGTH + stateLength;
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      if (state.length !== overallLength) {
        throw new Error(`Bad state length (expected ${overallLength} bytes, got ${state.length})`);
      }
      if (!hexStringEqualsUInt8(binary.hash, state.subarray(0, WASM_FUNC_HASH_LENGTH))) {
        throw new Error("This state was written by an incompatible hash implementation");
      }
      const internalState = state.subarray(WASM_FUNC_HASH_LENGTH);
      new Uint8Array(memoryBuffer, stateOffset, stateLength).set(internalState);
      initialized = true;
    };
    const isDataShort = (data) => {
      if (typeof data === "string") {
        return data.length < MAX_HEAP / 4;
      }
      return data.byteLength < MAX_HEAP;
    };
    let canSimplify = isDataShort;
    switch (binary.name) {
      case "argon2":
      case "scrypt":
        canSimplify = () => true;
        break;
      case "blake2b":
      case "blake2s":
        canSimplify = (data, initParam) => initParam <= 512 && isDataShort(data);
        break;
      case "blake3":
        canSimplify = (data, initParam) => initParam === 0 && isDataShort(data);
        break;
      case "xxhash64":
      // cannot simplify
      case "xxhash3":
      case "xxhash128":
      case "crc64":
        canSimplify = () => false;
        break;
    }
    const calculate = (data, initParam = null, digestParam = null) => {
      if (!canSimplify(data, initParam)) {
        init(initParam);
        update(data);
        return digest("hex", digestParam);
      }
      const buffer = getUInt8Buffer(data);
      memoryView.set(buffer);
      wasmInstance.exports.Hash_Calculate(buffer.length, initParam, digestParam);
      return getDigestHex(digestChars, memoryView, hashLength);
    };
    yield setupInterface();
    return {
      getMemory,
      writeMemory,
      getExports,
      setMemorySize,
      init,
      update,
      digest,
      save,
      load,
      calculate,
      hashLength
    };
  });
}
var mutex$l = new Mutex();
var name$k = "argon2";
var data$k = "AGFzbQEAAAABKQVgAX8Bf2AAAX9gEH9/f39/f39/f39/f39/f38AYAR/f39/AGACf38AAwYFAAECAwQFBgEBAoCAAgYIAX8BQYCABAsHUwUGbWVtb3J5AgAPX19zdGFja19wb2ludGVyAwASSGFzaF9TZXRNZW1vcnlTaXplAAAOSGFzaF9HZXRCdWZmZXIAAQ5IYXNoX0NhbGN1bGF0ZQAECsc2BV0DAX8BfgF/QQAhAQJAIABBACkDiIAEIgKnIgNGDQBBACEBAkAgACADayIAQRB2IABB//8DcUEAR2oiAEAAQX9HDQBB/wHADwtBACACIABBEHStfDcDiIAECyABwAt0AwJ/AX4BfwJAQQAoAoCABCIADQBBAD8AQRB0IgE2AoCABAJAQQApA4iABCICpyIDQYCAIEYNAEEAIQBBgIAgIANrIgNBEHYgA0H//wNxQQBHaiIDQABBf0YNAUEAIAIgA0EQdK18NwOIgAQLIAEhAAsgAAvcDgECfiAAIAQpAwAiECAAKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAMIBAgDCkDAIVCIIkiEDcDACAIIBAgCCkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgBCAQIAQpAwCFQiiJIhA3AwAgACAQIAApAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAwgECAMKQMAhUIwiSIQNwMAIAggECAIKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAEIBAgBCkDAIVCAYk3AwAgASAFKQMAIhAgASkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDSAQIA0pAwCFQiCJIhA3AwAgCSAQIAkpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAUgECAFKQMAhUIoiSIQNwMAIAEgECABKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACANIBAgDSkDAIVCMIkiEDcDACAJIBAgCSkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBSAQIAUpAwCFQgGJNwMAIAIgBikDACIQIAIpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIA4gECAOKQMAhUIgiSIQNwMAIAogECAKKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAGIBAgBikDAIVCKIkiEDcDACACIBAgAikDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgDiAQIA4pAwCFQjCJIhA3AwAgCiAQIAopAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAYgECAGKQMAhUIBiTcDACADIAcpAwAiECADKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAPIBAgDykDAIVCIIkiEDcDACALIBAgCykDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgByAQIAcpAwCFQiiJIhA3AwAgAyAQIAMpAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIA8gECAPKQMAhUIwiSIQNwMAIAsgECALKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAHIBAgBykDAIVCAYk3AwAgACAFKQMAIhAgACkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDyAQIA8pAwCFQiCJIhA3AwAgCiAQIAopAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAUgECAFKQMAhUIoiSIQNwMAIAAgECAAKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAPIBAgDykDAIVCMIkiEDcDACAKIBAgCikDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBSAQIAUpAwCFQgGJNwMAIAEgBikDACIQIAEpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAwgECAMKQMAhUIgiSIQNwMAIAsgECALKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAGIBAgBikDAIVCKIkiEDcDACABIBAgASkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgDCAQIAwpAwCFQjCJIhA3AwAgCyAQIAspAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAYgECAGKQMAhUIBiTcDACACIAcpAwAiECACKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACANIBAgDSkDAIVCIIkiEDcDACAIIBAgCCkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgByAQIAcpAwCFQiiJIhA3AwAgAiAQIAIpAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIA0gECANKQMAhUIwiSIQNwMAIAggECAIKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAHIBAgBykDAIVCAYk3AwAgAyAEKQMAIhAgAykDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDiAQIA4pAwCFQiCJIhA3AwAgCSAQIAkpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAQgECAEKQMAhUIoiSIQNwMAIAMgECADKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAOIBAgDikDAIVCMIkiEDcDACAJIBAgCSkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBCAQIAQpAwCFQgGJNwMAC+MdAQN/QQAhBEEAIAIpAwAgASkDAIU3A5CABEEAIAIpAwggASkDCIU3A5iABEEAIAIpAxAgASkDEIU3A6CABEEAIAIpAxggASkDGIU3A6iABEEAIAIpAyAgASkDIIU3A7CABEEAIAIpAyggASkDKIU3A7iABEEAIAIpAzAgASkDMIU3A8CABEEAIAIpAzggASkDOIU3A8iABEEAIAIpA0AgASkDQIU3A9CABEEAIAIpA0ggASkDSIU3A9iABEEAIAIpA1AgASkDUIU3A+CABEEAIAIpA1ggASkDWIU3A+iABEEAIAIpA2AgASkDYIU3A/CABEEAIAIpA2ggASkDaIU3A/iABEEAIAIpA3AgASkDcIU3A4CBBEEAIAIpA3ggASkDeIU3A4iBBEEAIAIpA4ABIAEpA4ABhTcDkIEEQQAgAikDiAEgASkDiAGFNwOYgQRBACACKQOQASABKQOQAYU3A6CBBEEAIAIpA5gBIAEpA5gBhTcDqIEEQQAgAikDoAEgASkDoAGFNwOwgQRBACACKQOoASABKQOoAYU3A7iBBEEAIAIpA7ABIAEpA7ABhTcDwIEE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";
var hash$k = "2b50b0d6";
var wasmJson$k = {
  name: name$k,
  data: data$k,
  hash: hash$k
};
var name$j = "blake2b";
var data$j = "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";
var hash$j = "22cf500a";
var wasmJson$j = {
  name: name$j,
  data: data$j,
  hash: hash$j
};
var mutex$k = new Mutex();
function validateBits$4(bits2) {
  if (!Number.isInteger(bits2) || bits2 < 8 || bits2 > 512 || bits2 % 8 !== 0) {
    return new Error("Invalid variant! Valid values: 8, 16, ..., 512");
  }
  return null;
}
function getInitParam$1(outputBits, keyBits) {
  return outputBits | keyBits << 16;
}
function createBLAKE2b(bits2 = 512, key = null) {
  if (validateBits$4(bits2)) {
    return Promise.reject(validateBits$4(bits2));
  }
  let keyBuffer = null;
  let initParam = bits2;
  if (key !== null) {
    keyBuffer = getUInt8Buffer(key);
    if (keyBuffer.length > 64) {
      return Promise.reject(new Error("Max key length is 64 bytes"));
    }
    initParam = getInitParam$1(bits2, keyBuffer.length);
  }
  const outputSize = bits2 / 8;
  return WASMInterface(wasmJson$j, outputSize).then((wasm) => {
    if (initParam > 512) {
      wasm.writeMemory(keyBuffer);
    }
    wasm.init(initParam);
    const obj = {
      init: initParam > 512 ? () => {
        wasm.writeMemory(keyBuffer);
        wasm.init(initParam);
        return obj;
      } : () => {
        wasm.init(initParam);
        return obj;
      },
      update: (data) => {
        wasm.update(data);
        return obj;
      },
      // biome-ignore lint/suspicious/noExplicitAny: Conflict with IHasher type
      digest: (outputType) => wasm.digest(outputType),
      save: () => wasm.save(),
      load: (data) => {
        wasm.load(data);
        return obj;
      },
      blockSize: 128,
      digestSize: outputSize
    };
    return obj;
  });
}
function encodeResult(salt, options, res) {
  const parameters = [
    `m=${options.memorySize}`,
    `t=${options.iterations}`,
    `p=${options.parallelism}`
  ].join(",");
  return `$argon2${options.hashType}$v=19$${parameters}$${encodeBase64(salt, false)}$${encodeBase64(res, false)}`;
}
var uint32View = new DataView(new ArrayBuffer(4));
function int32LE(x2) {
  uint32View.setInt32(0, x2, true);
  return new Uint8Array(uint32View.buffer);
}
function hashFunc(blake512, buf, len) {
  return __awaiter(this, void 0, void 0, function* () {
    if (len <= 64) {
      const blake = yield createBLAKE2b(len * 8);
      blake.update(int32LE(len));
      blake.update(buf);
      return blake.digest("binary");
    }
    const r = Math.ceil(len / 32) - 2;
    const ret = new Uint8Array(len);
    blake512.init();
    blake512.update(int32LE(len));
    blake512.update(buf);
    let vp = blake512.digest("binary");
    ret.set(vp.subarray(0, 32), 0);
    for (let i2 = 1; i2 < r; i2++) {
      blake512.init();
      blake512.update(vp);
      vp = blake512.digest("binary");
      ret.set(vp.subarray(0, 32), i2 * 32);
    }
    const partialBytesNeeded = len - 32 * r;
    let blakeSmall;
    if (partialBytesNeeded === 64) {
      blakeSmall = blake512;
      blakeSmall.init();
    } else {
      blakeSmall = yield createBLAKE2b(partialBytesNeeded * 8);
    }
    blakeSmall.update(vp);
    vp = blakeSmall.digest("binary");
    ret.set(vp.subarray(0, partialBytesNeeded), r * 32);
    return ret;
  });
}
function getHashType(type) {
  switch (type) {
    case "d":
      return 0;
    case "i":
      return 1;
    default:
      return 2;
  }
}
function argon2Internal(options) {
  return __awaiter(this, void 0, void 0, function* () {
    var _a3;
    const { parallelism, iterations, hashLength } = options;
    const password = getUInt8Buffer(options.password);
    const salt = getUInt8Buffer(options.salt);
    const version = 19;
    const hashType = getHashType(options.hashType);
    const { memorySize } = options;
    const secret = getUInt8Buffer((_a3 = options.secret) !== null && _a3 !== void 0 ? _a3 : "");
    const [argon2Interface, blake512] = yield Promise.all([
      WASMInterface(wasmJson$k, 1024),
      createBLAKE2b(512)
    ]);
    argon2Interface.setMemorySize(memorySize * 1024 + 1024);
    const initVector = new Uint8Array(24);
    const initVectorView = new DataView(initVector.buffer);
    initVectorView.setInt32(0, parallelism, true);
    initVectorView.setInt32(4, hashLength, true);
    initVectorView.setInt32(8, memorySize, true);
    initVectorView.setInt32(12, iterations, true);
    initVectorView.setInt32(16, version, true);
    initVectorView.setInt32(20, hashType, true);
    argon2Interface.writeMemory(initVector, memorySize * 1024);
    blake512.init();
    blake512.update(initVector);
    blake512.update(int32LE(password.length));
    blake512.update(password);
    blake512.update(int32LE(salt.length));
    blake512.update(salt);
    blake512.update(int32LE(secret.length));
    blake512.update(secret);
    blake512.update(int32LE(0));
    const segments = Math.floor(memorySize / (parallelism * 4));
    const lanes = segments * 4;
    const param = new Uint8Array(72);
    const H0 = blake512.digest("binary");
    param.set(H0);
    for (let lane = 0; lane < parallelism; lane++) {
      param.set(int32LE(0), 64);
      param.set(int32LE(lane), 68);
      let position = lane * lanes;
      let chunk = yield hashFunc(blake512, param, 1024);
      argon2Interface.writeMemory(chunk, position * 1024);
      position += 1;
      param.set(int32LE(1), 64);
      chunk = yield hashFunc(blake512, param, 1024);
      argon2Interface.writeMemory(chunk, position * 1024);
    }
    const C = new Uint8Array(1024);
    writeHexToUInt8(C, argon2Interface.calculate(new Uint8Array([]), memorySize));
    const res = yield hashFunc(blake512, C, hashLength);
    if (options.outputType === "hex") {
      const digestChars = new Uint8Array(hashLength * 2);
      return getDigestHex(digestChars, res, hashLength);
    }
    if (options.outputType === "encoded") {
      return encodeResult(salt, options, res);
    }
    return res;
  });
}
var validateOptions$3 = (options) => {
  var _a3;
  if (!options || typeof options !== "object") {
    throw new Error("Invalid options parameter. It requires an object.");
  }
  if (!options.password) {
    throw new Error("Password must be specified");
  }
  options.password = getUInt8Buffer(options.password);
  if (options.password.length < 1) {
    throw new Error("Password must be specified");
  }
  if (!options.salt) {
    throw new Error("Salt must be specified");
  }
  options.salt = getUInt8Buffer(options.salt);
  if (options.salt.length < 8) {
    throw new Error("Salt should be at least 8 bytes long");
  }
  options.secret = getUInt8Buffer((_a3 = options.secret) !== null && _a3 !== void 0 ? _a3 : "");
  if (!Number.isInteger(options.iterations) || options.iterations < 1) {
    throw new Error("Iterations should be a positive number");
  }
  if (!Number.isInteger(options.parallelism) || options.parallelism < 1) {
    throw new Error("Parallelism should be a positive number");
  }
  if (!Number.isInteger(options.hashLength) || options.hashLength < 4) {
    throw new Error("Hash length should be at least 4 bytes.");
  }
  if (!Number.isInteger(options.memorySize)) {
    throw new Error("Memory size should be specified.");
  }
  if (options.memorySize < 8 * options.parallelism) {
    throw new Error("Memory size should be at least 8 * parallelism.");
  }
  if (options.outputType === void 0) {
    options.outputType = "hex";
  }
  if (!["hex", "binary", "encoded"].includes(options.outputType)) {
    throw new Error(`Insupported output type ${options.outputType}. Valid values: ['hex', 'binary', 'encoded']`);
  }
};
function argon2id(options) {
  return __awaiter(this, void 0, void 0, function* () {
    validateOptions$3(options);
    return argon2Internal(Object.assign(Object.assign({}, options), { hashType: "id" }));
  });
}
var mutex$j = new Mutex();
var mutex$i = new Mutex();
var mutex$h = new Mutex();
var mutex$g = new Mutex();
var polyBuffer = new Uint8Array(8);
var mutex$f = new Mutex();
var mutex$e = new Mutex();
var mutex$d = new Mutex();
var mutex$c = new Mutex();
var mutex$b = new Mutex();
var mutex$a = new Mutex();
var mutex$9 = new Mutex();
var mutex$8 = new Mutex();
var mutex$7 = new Mutex();
var mutex$6 = new Mutex();
var mutex$5 = new Mutex();
var seedBuffer$2 = new Uint8Array(8);
var mutex$4 = new Mutex();
var seedBuffer$1 = new Uint8Array(8);
var mutex$3 = new Mutex();
var seedBuffer = new Uint8Array(8);
var mutex$2 = new Mutex();
var mutex$1 = new Mutex();
var mutex = new Mutex();

// src/vault.js
var KDF = { m: 65536, t: 3, p: 1 };
var b64 = (u82) => {
  let s = "";
  for (let i2 = 0; i2 < u82.length; i2 += 32768) s += String.fromCharCode(...u82.subarray(i2, i2 + 32768));
  return btoa(s);
};
var unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
var random = (n) => crypto.getRandomValues(new Uint8Array(n));
var header = (r) => new TextEncoder().encode(JSON.stringify([r.app, r.v, r.savedAt, r.kdf.m, r.kdf.t, r.kdf.p, r.salt]));
async function deriveKey(passphrase, salt, kdf) {
  const bytes = await argon2id({
    password: passphrase.normalize("NFKC"),
    salt,
    memorySize: kdf.m,
    iterations: kdf.t,
    parallelism: kdf.p,
    hashLength: 32,
    outputType: "binary"
  });
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  bytes.fill(0);
  return key;
}
async function newLock(passphrase) {
  const salt = random(16);
  return { salt: b64(salt), kdf: KDF, key: await deriveKey(passphrase, salt, KDF) };
}
async function seal(data, lock) {
  const r = { app: "client-birthdays", v: 1, savedAt: (/* @__PURE__ */ new Date()).toISOString(), kdf: lock.kdf, salt: lock.salt };
  const iv = random(12);
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: header(r) }, lock.key, plain);
  return { ...r, iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}
async function openWith(r, lock) {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(r.iv), additionalData: header(r) }, lock.key, unb64(r.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}
async function open(r, passphrase) {
  const lock = { salt: r.salt, kdf: r.kdf, key: await deriveKey(passphrase, unb64(r.salt), r.kdf) };
  return { lock, data: await openWith(r, lock) };
}
function readRecord(text) {
  try {
    const r = JSON.parse(text), k = r.kdf;
    const sane = [k.m, k.t, k.p].every(Number.isInteger) && k.m >= 19456 && k.m <= 262144 && k.t >= 2 && k.t <= 10 && k.p >= 1 && k.p <= 4;
    if (r.app === "client-birthdays" && r.v === 1 && sane && !isNaN(Date.parse(r.savedAt)) && [r.salt, r.iv, r.ct].every((x2) => typeof x2 === "string")) return r;
  } catch {
  }
  return null;
}
function idb(mode, run) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("client-birthdays", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("vault");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result, tx = db.transaction("vault", mode), out = run(tx.objectStore("vault"));
      tx.oncomplete = () => {
        db.close();
        resolve(out.result);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
var loadRecord = () => idb("readonly", (s) => s.get("record"));
var storeRecord = (r) => idb("readwrite", (s) => s.put(r, "record"));
var eraseRecord = () => idb("readwrite", (s) => s.clear());
var loadDevice = () => idb("readonly", (s) => s.get("device"));
var storeDevice = (d) => idb("readwrite", (s) => s.put(d, "device"));

// src/names.js
var TITLES = /^(tan sri|puan sri|toh puan|dato['’`]? ?(seri|sri|paduka|wira|hajjah|haji|hj|dr)?|datuk ?(seri|wira|patinggi|haji|dr)?|datin ?(seri|sri|paduka|wira|dr)?|tun|yb|prof|dr|ir|ts|haji|hajah|hajjah|hj|hjh|encik|en|puan|pn|cik|mr|mrs|ms|mdm|madam|miss)\.?\s+/i;
var CHILD_OF = /\s+(bin|binti|binte|bint|bt|bte|bnt|bn|b|anak\s+(?:lelaki|perempuan)|anak|ak|a\s*[/\\]\s*[lpk]|[sd]\s*[/\\]\s*o)\.?\s+(?=\S)/i;
var FAMILY = new Set(`ang au aw bong boo chai cham chan chang chau cheah chee chen cheng cheok cheong chew chia chiam chiang chiew chin ching chiu cho chong choo chooi chou chow choy choong chu chua chuah chui chung chong eng er fam fan fong foo foong fung gan goh gooi goon gui guan han hau heng hew hiew ho hoe hoh hong hoo hooi hor hoo how hui hwang kang kee keh khaw kho khong khoo khor khoong kiew ko koay koh kok kong koo kow kua kuan kueh kwan kwek kwok kwong lai lam lau law lau lee leong leow lew liang liao liau liaw liew lim lin ling liong liow liu lo loh loi loke loo looi looh low lu lua lui luk lum mah mak mok moo moy neo neoh ng ngai ngan ngeow ngo ngoh ngu ong ooi oon oh pang peh phang phoon phua poh pong poon pua pui quah quek saw seah see seet seow shee siah siaw siew sim sin siow sit siu soh soo soon soong su sum sung tai tam tan tang tay te tee teh teng teo teoh tew thong thoo tiew tiong toh tok tong tsang tse voon wee wong woo woon wu yam yang yap yau yaw yeap yee yeo yeoh yeong yew yim yin yip yiu yong yoong you young yu yuen yung zhang zhao zheng zhong zhou zhu`.split(/\s+/));
var tidy = (s) => s === s.toUpperCase() || s === s.toLowerCase() ? s.toLowerCase().replace(/(^|[\s\-(.'’])(\p{L})/gu, (m, a, b) => /['’]/.test(a) ? m : a + b.toUpperCase()) : s;
function givenName(full) {
  let s = full.replace(/[,]/g, " ").replace(/\s+/g, " ").trim();
  for (let t; (t = s.replace(TITLES, "")) !== s && t; ) s = t;
  const done = (name, sure) => ({ name: tidy(name.trim()) || tidy(s), sure });
  const parts = s.split(CHILD_OF);
  let first = parts[0].split("@")[0].trim();
  if (parts.length > 1 && first) return done(first.replace(/\s+(singh|kaur)$/i, ""), true);
  if (/\s(singh|kaur)\b/i.test(first)) return done(first.split(/\s+(?:singh|kaur)\b/i)[0], true);
  const words = first.split(" ");
  if (words.length === 1) return done(first, true);
  if (/^wan$/i.test(words[0])) return done(words.slice(1).join(" "), false);
  const at = words.findIndex((w) => FAMILY.has(w.toLowerCase()));
  if (at === 0) return done(words.slice(1).join(" "), true);
  if (at > 0) return done(words.slice(0, at).join(" "), at === 1);
  return done(words.length > 2 ? words.slice(0, -1).join(" ") : words[0], false);
}

// src/calendar.js
var REMINDERS = { none: null, day: "PT9H", before: "-PT15H" };
var p2 = (n) => String(n).padStart(2, "0");
var ymd = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
var escape = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ").trim();
function fold(line) {
  const out = [];
  let part = "", size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 74) {
      out.push(part);
      part = " ";
      size = 1;
    }
    part += ch;
    size += n;
  }
  return [...out, part].join("\r\n");
}
function toIcs(people, reminder = "day", now = /* @__PURE__ */ new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ""), alarm = REMINDERS[reminder];
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Client birthdays//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Client birthdays"];
  for (const { uid, name, p } of people) {
    const d = nextBirthday(p, now).date, end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), title = `Birthday: ${escape(name)}`;
    const rule = p.month === 2 && p.day === 29 ? "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1" : "FREQ=YEARLY";
    lines.push("BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(end)}`, `RRULE:${rule}`, `SUMMARY:${title}`, "TRANSP:TRANSPARENT", "CLASS:PRIVATE");
    if (alarm) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, `TRIGGER:${alarm}`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

// src/themes.js
var T = (id, name, h2, c, field2, accent) => ({ id, name, h: h2, c, field: field2, accent });
var THEMES = [
  T("berry", "Berry", 355, 0.142, 0.4, [0.86, 0.165, 86]),
  T("ocean", "Ocean", 250, 0.115, 0.42, [0.86, 0.165, 86]),
  T("indigo", "Indigo", 277, 0.145, 0.36, [0.84, 0.13, 65]),
  T("violet", "Violet", 303, 0.155, 0.4, [0.87, 0.16, 95]),
  T("teal", "Teal", 200, 0.07, 0.41, [0.85, 0.13, 75]),
  T("forest", "Forest", 152, 0.085, 0.4, [0.88, 0.165, 98]),
  T("olive", "Olive", 118, 0.075, 0.41, [0.84, 0.13, 65]),
  T("terracotta", "Terracotta", 42, 0.12, 0.43, [0.88, 0.14, 92]),
  T("crimson", "Crimson", 22, 0.15, 0.4, [0.87, 0.15, 86]),
  T("graphite", "Graphite", 255, 0.014, 0.34, [0.84, 0.12, 225])
];

// src/policy.js
var MON = { jan: 1, feb: 2, mar: 3, mac: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, ogo: 8, ogos: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dis: 12 };
function parseDate(text) {
  const s = String(text ?? "").trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?.*$/, "");
  let m, y, mo, d;
  if (m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)) [, y, mo, d] = m;
  else if (m = s.match(/^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4}|\d{2})$/)) [, d, mo, y] = m;
  else if (m = s.match(/^(?:(\d{1,2})(?:st|nd|rd|th)?[-/.\s]+)?([a-z]{3,9})\.?[-/,\s]+(\d{4}|\d{2})$/i)) {
    d = m[1] || 1;
    mo = MON[m[2].toLowerCase()] || MON[m[2].slice(0, 3).toLowerCase()];
    y = m[3];
  } else return null;
  y = +y;
  mo = +mo;
  d = +d;
  if (y < 100) y += y > 69 ? 1900 : 2e3;
  const date = new Date(y, mo - 1, d);
  return y >= 1900 && y <= 2150 && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}
function addYears(date, n) {
  const y = date.getFullYear() + n, last = new Date(y, date.getMonth() + 1, 0).getDate();
  return new Date(y, date.getMonth(), Math.min(date.getDate(), last));
}
function fullYears(from, to) {
  const n = to.getFullYear() - from.getFullYear();
  return addYears(from, n) > to ? n - 1 : n;
}
var STATUS = { contacted: "Contacted", upgraded: "Upgraded", declined: "Not interested" };
var MESSAGE = "Hi {name}, your {plan} policy has now been running for {years} years. Would you like a short review to check that it still suits your needs?";
var newReview = (columns, rows) => ({ ...guessColumns(columns, rows), years: 1, v: 2, marks: {}, message: MESSAGE });
function guessColumns(columns, rows) {
  const share = (i2) => {
    const filled = rows.filter((r) => r[i2]);
    return filled.length ? filled.filter((r) => parseDate(r[i2])).length / filled.length : 0;
  };
  const dates = columns.map((c, i2) => i2).filter((i2) => share(i2) > 0.5 && !/birth|lahir|\bdob\b|expir|matur|tamat|\bend\b|luput/i.test(columns[i2].name));
  const named = dates.find((i2) => /start|mula|commence|incept|effective|issue|kuat\s?kuasa|\bdoc\b|\brcd\b/i.test(columns[i2].name));
  const start2 = named ?? (dates.length === 1 ? dates[0] : -1);
  const plan = columns.findIndex((c, i2) => i2 !== start2 && /plan|pelan|product|produk|type|jenis|policy|polisi|\bpolis\b/i.test(c.name) && !/\bno\b|number|nombor|date|tarikh|status|premium|amount|sum/i.test(c.name) && new Set(rows.map((r) => r[i2].toLowerCase())).size <= 40);
  return { start: columns[start2]?.name ?? "", plan: columns[plan]?.name ?? "" };
}
var planKey = (plan) => plan.trim().toLowerCase();
var dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function buildPolicies(clients2, columns, review, today2 = /* @__PURE__ */ new Date()) {
  const col = (name) => name ? columns.findIndex((c) => c.name === name) : -1, s = col(review.start), p = col(review.plan), out = [];
  if (s < 0) return out;
  const now = new Date(today2.getFullYear(), today2.getMonth(), today2.getDate());
  for (const client of clients2) {
    const seen = /* @__PURE__ */ new Set();
    for (const row of client.rows) {
      const plan = p < 0 ? "" : row[p], start2 = parseDate(row[s]);
      const key = [client.p.ok ? client.p.id : client.name.toLowerCase(), planKey(plan), start2 ? dayKey(start2) : row[s]].join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const policy = { client, row, plan, start: start2, key, mark: review.marks[key]?.status === "none" ? void 0 : review.marks[key] };
      out.push(policy);
      if (!start2) {
        policy.state = "unknown";
        continue;
      }
      policy.limit = review.years;
      policy.years = Math.max(0, fullYears(start2, now));
      policy.due = addYears(start2, policy.limit);
      const closed = policy.mark && policy.mark.status !== "contacted";
      if (closed) {
        const [y, m, d] = policy.mark.on.split("-").map(Number), again = addYears(new Date(y, m - 1, d), policy.limit);
        if (again > policy.due) policy.due = again;
      }
      policy.days = Math.round((policy.due - now) / 864e5);
      policy.state = policy.mark?.status === "contacted" ? "contacted" : closed && policy.days > 0 ? "closed" : policy.days <= 0 ? "due" : policy.days <= 90 ? "soon" : "later";
    }
  }
  return out.sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9) || a.client.name.localeCompare(b.client.name));
}
var markedOn = dayKey;
function mergeMarks(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, m] of Object.entries(b)) if (!out[k] || (m.at || 0) > (out[k].at || 0)) out[k] = m;
  return out;
}
var fillMessage = (text, { name, plan, years }) => text.replace(/\{name\}/g, name).replace(/\{plan\} ?/g, plan ? plan + " " : "").replace(/\{years\} years/g, years === 1 ? "1 year" : `${years} years`).replace(/\{years\}/g, years);

// src/sample.js
function sampleData() {
  const first = "Aisyah Farid Mei Ling Kumar Nurul Hafiz Siti Wei Jie Priya Azman Kavitha Rahim Li Na Suresh Zainab Daniel Amira Jason Fatimah Arjun Salmah Ken Hui Min Ismail Deepa Rosnah Marcus Halim Anita".split(" ");
  const last = "Rahman Tan Abdullah Lim Nair Yusof Wong Ibrahim Raj Othman Lee Hassan Pillai Chong Karim".split(" ");
  const plans = ["Medical", "Life", "Investment", "Motor"], cities = ["Shah Alam", "Petaling Jaya", "Johor Bahru", "Ipoh", "George Town"];
  const codes = ["10", "14", "01", "08", "07", "10", "14", "12", "13", "03"];
  const now = /* @__PURE__ */ new Date(), p22 = (n) => String(n).padStart(2, "0");
  const rows = [];
  for (let i2 = 0; i2 < 64; i2++) {
    const near = [0, 2, 5, -4, 9, -11, 16][i2];
    const d = near === void 0 ? new Date(2001, i2 * 7 % 12, 1 + i2 * 11 % 28) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + near);
    const yy = [58, 63, 67, 71, 74, 78, 81, 84, 86, 88, 90, 92, 94, 96, 99, 1, 3][i2 * 5 % 17];
    let id = `${p22(yy)}${p22(d.getMonth() + 1)}${p22(d.getDate())}-${codes[i2 % 10]}-${5e3 + i2 * 37}`;
    if (i2 === 40) id = "881332-10-5512";
    if (i2 === 51) id = "";
    rows.push([`${first[i2 % first.length]} ${last[i2 * 4 % 15]}`, id, `01${i2 % 9}-555 ${String(1e3 + i2 * 83).slice(0, 4)}`, `client${i2 + 1}@example.com`, plans[(i2 * 3 + (i2 >> 2)) % 4], cities[(i2 * 2 + (i2 >> 3)) % 5], `0000 ${1e3 + i2 * 61}`, `${1 + i2 * 13 % 28}/${1 + i2 * 5 % 12}/${now.getFullYear() - i2 * 7 % 11}`]);
  }
  for (const [i2, plan] of [[0, "Motor"], [3, "Life"]]) {
    const r = [...rows[i2]];
    r[4] = plan;
    rows.push(r);
  }
  return {
    source: "Sample clients",
    rows,
    map: { name: 0, id: 1, phone: 2 },
    columns: ["Name", "IC number", "Phone", "Email", "Policy type", "City", "Bank account", "Start date"].map((name, i2) => ({ name, mode: i2 === 1 || i2 === 6 ? "mask" : "show" }))
  };
}

// src/app.js
var DEMO = false;
var MONTHS = "January February March April May June July August September October November December".split(" ");
var app = document.getElementById("app");
var S = { data: null, lock: null, sample: false, view: "dashboard", month: (/* @__PURE__ */ new Date()).getMonth(), filter: "all", q: "", sort: "name", by: "Gender", limit: 100, reminder: "day" };
S.autoLock = null;
var policies = [];
var clients = [];
var today = /* @__PURE__ */ new Date();
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === void 0 || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (["value", "checked", "selected", "className"].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(3).filter((x2) => x2 !== null && x2 !== void 0 && x2 !== false).map((x2) => x2 instanceof Node ? x2 : String(x2)));
  return el;
}
var show = (...nodes) => app.replaceChildren(...nodes.flat().filter(Boolean));
var plural = (n, one, many = one + "s") => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;
var dateText = (d, opts = { day: "numeric", month: "long", year: "numeric" }) => d.toLocaleDateString("en-GB", opts);
var when = (n) => n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`;
var field = (label, input, hint) => h("label", { className: "field" }, h("span", {}, label), input, hint && h("small", {}, hint));
var select = (id, options, value, onchange) => h(
  "select",
  { id, onchange: (e) => onchange(e.target.value) },
  options.map(([v, t]) => h("option", { value: v, selected: String(v) === String(value) }, t))
);
function dialog(title, body, id = "dialog") {
  const d = h(
    "dialog",
    { id, "aria-label": title, onclick: (e) => e.target === d && d.close(), onclose: () => d.remove() },
    h("div", { className: "sheet" }, h("header", {}, h("h2", {}, title), h("button", { className: "quiet", onclick: () => d.close() }, "Close")), body)
  );
  document.body.append(d);
  d.showModal();
  return d;
}
function toast(text) {
  document.querySelector(".toast")?.remove();
  const t = h("div", { className: "toast", role: "status" }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 5e3);
}
var root = document.documentElement;
var paintFrame = () => document.querySelector("meta[name=theme-color]")?.setAttribute("content", getComputedStyle(root).getPropertyValue("--field").trim());
function setTheme(id) {
  root.dataset.color = id;
  try {
    localStorage.setItem("color", id);
  } catch {
  }
  paintFrame();
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintFrame);
function themePicker() {
  const pick = (i2) => {
    setTheme(THEMES[i2].id);
    buttons.forEach((b, n) => {
      b.setAttribute("aria-checked", n === i2);
      b.tabIndex = n === i2 ? 0 : -1;
    });
  };
  const current = Math.max(0, THEMES.findIndex((t) => t.id === root.dataset.color));
  const buttons = THEMES.map((t, i2) => h("button", { role: "radio", "data-color": t.id, "aria-checked": String(i2 === current), tabindex: i2 === current ? "0" : "-1", onclick: () => pick(i2), onkeydown: (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (i2 + step + THEMES.length) % THEMES.length;
    pick(next);
    buttons[next].focus();
  } }, h("span", { className: "look", "aria-hidden": "true" }, h("i"), h("i"), h("i")), t.name));
  return h(
    "section",
    { className: "block" },
    h("h2", {}, "Color theme"),
    h("div", { className: "themes", role: "radiogroup", "aria-label": "Color theme" }, buttons),
    h("p", { className: "note" }, "Light or dark follows your device. Each device keeps its own theme.")
  );
}
var idle;
var hiddenAt = 0;
var picking = false;
async function lockNow() {
  if (!S.data || S.sample) return;
  S.data = S.lock = null;
  clients = [];
  policies = [];
  app.replaceChildren();
  document.querySelectorAll("dialog").forEach((d) => d.remove());
  try {
    await storeDevice({ autoLock: S.autoLock, lock: null });
  } catch {
  }
  location.reload();
}
var locks = () => S.data && !S.sample && S.autoLock !== 0;
function touch() {
  clearTimeout(idle);
  if (locks()) idle = setTimeout(lockNow, S.autoLock * 6e4);
}
var rememberDevice = () => storeDevice({ autoLock: S.autoLock, lock: S.autoLock === 0 ? S.lock : null });
for (const e of ["pointerdown", "keydown", "scroll"]) addEventListener(e, touch, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => {
  const grace = picking ? 10 * 6e4 : 6e4;
  if (document.hidden) {
    hiddenAt = Date.now();
    document.body.classList.add("veil");
    if (locks()) {
      clearTimeout(idle);
      idle = setTimeout(lockNow, grace);
    }
  } else {
    if (locks() && hiddenAt && Date.now() - hiddenAt > grace) return lockNow();
    document.body.classList.remove("veil");
    const now = /* @__PURE__ */ new Date();
    if (S.data && now.toDateString() !== today.toDateString()) {
      compute();
      main();
    }
    touch();
  }
});
var FILE_TYPES = ".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain,application/octet-stream";
function fileButton(label, onfile, className = "primary") {
  const input = h("input", { type: "file", accept: FILE_TYPES, hidden: true, onchange: async () => {
    picking = false;
    const f = input.files[0];
    input.value = "";
    if (f) onfile(f);
  }, oncancel: () => {
    picking = false;
  } });
  return h("span", {}, h("button", { className, type: "button", onclick: () => {
    picking = true;
    input.click();
  } }, label), input);
}
var errorBox = () => h("p", { className: "error", role: "alert" });
async function openFile(file, err2) {
  err2.textContent = "";
  try {
    if (file.size > 4e7) throw new FileProblem("This file is larger than 40 MB.");
    const buffer = await file.arrayBuffer();
    const record = new Uint8Array(buffer)[0] === 123 && readRecord(new TextDecoder().decode(buffer));
    if (record) return unlockScreen(record, true);
    setupColumns(await readSheets(buffer, file.name), file.name);
  } catch (e) {
    err2.textContent = e instanceof FileProblem ? e.message : "This file could not be opened. Please try again.";
  }
}
var gate = (title, ...body) => {
  document.body.className = "gate";
  show(h("main", { className: "card" }, h("div", { className: "mark", "aria-hidden": "true" }), h("h1", {}, title), ...body));
};
function welcome() {
  const err2 = errorBox();
  gate(
    "Client birthdays",
    h("p", {}, "Open your Excel client list, or the encrypted copy from your Google Drive. The file is read on this device and is never uploaded by this app."),
    h(
      "div",
      { className: "actions" },
      fileButton("Open a file", (f) => openFile(f, err2)),
      h("button", { className: "quiet", onclick: startSample }, "Try it with sample clients")
    ),
    err2
  );
}
function startSample() {
  S.sample = true;
  S.data = sampleData();
  start();
}
function setupColumns(sheets, source) {
  let sheet = 0, a = analyse(sheets[0]);
  const previous = !S.sample && S.data;
  const reuse = () => {
    if (!previous) return;
    a.columns.forEach((c) => {
      const old = previous.columns.find((o) => o.name === c.name);
      if (old) c.mode = old.mode;
    });
    (previous.leftOut || []).forEach((n) => {
      const c = a.columns.find((x2) => x2.name === n);
      if (c) c.mode = "drop";
    });
  };
  reuse();
  const draw = () => {
    const opts = [[-1, "Not in this file"], ...a.columns.map((c, i2) => [i2, c.name])];
    const good = a.rows.filter((r) => parseId(r[a.map.id]).ok).length;
    const pick = (key, label) => field(label, select("map-" + key, opts, a.map[key], (v) => {
      a.map[key] = +v;
      if (key === "id" && +v >= 0) a.columns[v].mode = "mask";
      draw();
    }));
    const err2 = errorBox();
    gate(
      "Check your columns",
      sheets.length > 1 && field("Excel sheet", select("sheet", sheets.map((s, i2) => [i2, s.name]), sheet, (v) => {
        sheet = +v;
        a = analyse(sheets[v]);
        reuse();
        draw();
      })),
      h("p", {}, `${plural(a.rows.length, "client row")} found. ${a.map.id < 0 ? "No ID column was recognised, so please choose it." : `${plural(good, "birthday")} can be read from the ID numbers.`}`),
      h("div", { className: "fields" }, pick("id", "ID number"), pick("name", "Client name"), pick("phone", "Phone")),
      h("h2", {}, "How to treat each column"),
      h("p", { className: "note" }, "Hidden columns stay covered until you tap Show. Columns left out are never stored in the app."),
      h("div", { className: "columns" }, a.columns.map((c, i2) => h(
        "label",
        {},
        h("span", {}, c.name),
        i2 === a.map.id || i2 === a.map.name ? h("em", {}, i2 === a.map.id ? "Hidden" : "Shown") : select("mode-" + i2, [["show", "Shown"], ["mask", "Hidden until tapped"], ["drop", "Leave out"]], c.mode, (v) => {
          c.mode = v;
        })
      ))),
      h(
        "div",
        { className: "actions" },
        h("button", { className: "primary", onclick: next }, "Continue"),
        h("button", { className: "quiet", onclick: () => previous ? main() : boot() }, "Cancel")
      ),
      err2
    );
    async function next() {
      if (a.map.id < 0 || a.map.name < 0) {
        err2.textContent = "Choose the ID number column and the client name column first.";
        return;
      }
      if (a.map.phone === a.map.id || a.map.phone === a.map.name) a.map.phone = -1;
      a.columns[a.map.id].mode = "mask";
      a.columns[a.map.name].mode = "show";
      const keep = a.columns.map((_, i2) => i2).filter((i2) => a.columns[i2].mode !== "drop");
      const data = {
        source,
        listAt: Date.now(),
        calendar: previous?.calendar || {},
        review: previous?.review,
        leftOut: a.columns.filter((c) => c.mode === "drop").map((c) => c.name),
        columns: keep.map((i2) => a.columns[i2]),
        rows: a.rows.map((r) => keep.map((i2) => r[i2])),
        map: Object.fromEntries(Object.entries(a.map).map(([k, i2]) => [k, keep.indexOf(i2)]))
      };
      if (!previous) return createPassphrase(data);
      S.data = data;
      await persist();
      start();
      toast("Client list replaced. Save a new encrypted copy to your Google Drive for your other device.");
    }
  };
  draw();
}
function passphraseProblem(p, again) {
  if (p.length < 7) return "Use at least 7 characters.";
  if (/^\d+$/.test(p) || new Set(p.toLowerCase()).size < 4) return "That is too easy to guess. Mix letters with numbers or symbols.";
  if (p !== again) return "The two entries do not match.";
}
var secretInput = (id, kind) => h("input", { id, type: "password", autocomplete: kind, required: true, autocapitalize: "none", spellcheck: "false" });
var userField = () => h("input", { type: "text", name: "username", autocomplete: "username", value: "Client birthdays", readonly: true, className: "offscreen", tabindex: "-1", "aria-hidden": "true" });
function newPassphraseForm(label, onsubmit) {
  const p = secretInput("new-pass", "new-password"), again = secretInput("new-pass-2", "new-password"), err2 = errorBox();
  const go = h("button", { className: "primary" }, label);
  return h("form", { onsubmit: async (e) => {
    e.preventDefault();
    err2.textContent = passphraseProblem(p.value, again.value) || "";
    if (err2.textContent) return;
    go.disabled = true;
    go.textContent = "Encrypting\u2026";
    await new Promise((r) => setTimeout(r, 30));
    try {
      await onsubmit(p.value, err2);
    } catch {
      err2.textContent = "The data could not be saved on this device. Check that private browsing is off.";
    }
    go.disabled = false;
    go.textContent = label;
  } }, userField(), field("New passphrase", p, "At least 7 characters, not only numbers. Longer is safer."), field("Type it again", again), err2, h("div", { className: "actions" }, go));
}
function createPassphrase(data) {
  gate(
    "Choose a passphrase",
    h("p", {}, "It encrypts your client list, and you need the same one on every device. Nobody can recover it for you, so keep it somewhere safe and keep your original Excel file."),
    newPassphraseForm("Encrypt and open", async (pass) => {
      const lock = await newLock(pass);
      await storeRecord(await seal(data, lock));
      S.data = data;
      S.lock = lock;
      S.sample = false;
      navigator.storage?.persist?.();
      start();
    })
  );
}
function unlockScreen(record, incoming) {
  const p = secretInput("pass", "current-password"), err2 = errorBox(), go = h("button", { className: "primary" }, "Unlock");
  const other = errorBox();
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault();
    go.disabled = true;
    go.textContent = "Unlocking\u2026";
    err2.textContent = "";
    await new Promise((r) => setTimeout(r, 30));
    try {
      const { data, lock } = await open(record, p.value);
      if (incoming) {
        const current = await loadRecord();
        const mine = current && await open(current, p.value).then((x2) => x2.data, () => null);
        const older = mine ? (mine.listAt || 0) > (data.listAt || 0) : current && current.savedAt > record.savedAt;
        if (older && !form.dataset.sure) {
          form.dataset.sure = "1";
          err2.textContent = `The client list in this copy is older than the one already on this device (copy saved ${dateText(new Date(record.savedAt))}). Tap Unlock again to use it anyway.`;
          go.disabled = false;
          go.textContent = "Unlock";
          return;
        }
        await storeRecord(record);
        navigator.storage?.persist?.();
        if (mine) {
          data.calendar = { ...mine.calendar, ...data.calendar };
          const latest = current.savedAt > record.savedAt && mine.review || data.review || mine.review;
          if (latest) data.review = { ...latest, marks: mergeMarks(mine.review?.marks, data.review?.marks) };
        }
        S.data = data;
        S.lock = lock;
        S.sample = false;
        if (mine) await persist();
        else S.savedAt = record.savedAt;
      } else {
        S.data = data;
        S.lock = lock;
        S.savedAt = record.savedAt;
        S.sample = false;
      }
      start();
    } catch {
      err2.textContent = "That passphrase did not unlock the list.";
      go.disabled = false;
      go.textContent = "Unlock";
      p.select();
    }
  } }, userField(), field("Passphrase", p), err2, h("div", { className: "actions" }, go));
  gate(
    incoming ? "Open encrypted copy" : "Client birthdays",
    h("p", {}, `Encrypted list saved ${dateText(new Date(record.savedAt))}.`),
    form,
    h(
      "details",
      {},
      h("summary", {}, "Other options"),
      h(
        "div",
        { className: "actions" },
        fileButton("Open a newer copy", (f) => openFile(f, other), "quiet"),
        h("button", { className: "quiet", onclick: eraseDialog }, "Forgotten passphrase")
      ),
      other
    )
  );
  p.focus();
}
function eraseDialog() {
  dialog("Erase this device's copy?", h(
    "div",
    {},
    h("p", {}, "A forgotten passphrase cannot be recovered. You can erase the encrypted list from this device and start again from your Excel file. Your Excel file and your Google Drive are not touched."),
    h("div", { className: "actions" }, h("button", { className: "danger", onclick: async () => {
      await eraseRecord();
      S.data = null;
      location.reload();
    } }, "Erase from this device"))
  ));
}
async function persist() {
  if (S.sample) return;
  const r = await seal(S.data, S.lock);
  await storeRecord(r);
  S.savedAt = r.savedAt;
}
function compute() {
  today = /* @__PURE__ */ new Date();
  clients = buildClients(S.data, today);
  const { columns, rows } = S.data, review = S.data.review ||= newReview(columns, rows);
  if (!review.v) {
    if (review.years === 5) review.years = 1;
    review.v = 2;
  }
  if (!columns.some((c) => c.name === review.start)) Object.assign(review, guessColumns(columns, rows));
  policies = buildPolicies(clients, columns, review, today);
}
function start() {
  if (!S.sample) {
    S.autoLock ??= S.data.autoLock || 3;
    rememberDevice().catch(() => {
    });
  }
  compute();
  S.month = today.getMonth();
  S.view = "dashboard";
  S.filter = "all";
  S.q = "";
  touch();
  main();
}
function main() {
  document.body.className = "open";
  const tab = (id, label) => h("button", { "aria-current": S.view === id ? "page" : null, onclick: () => {
    S.view = id;
    main();
    scrollTo(0, 0);
  } }, label);
  show(
    h("header", { className: "bar" }, h(
      "div",
      { className: "wrap" },
      h("strong", {}, "Client birthdays"),
      h("nav", { "aria-label": "Main" }, tab("dashboard", "Dashboard"), tab("clients", "Clients"), tab("reviews", "Reviews"), tab("settings", "Settings")),
      !S.sample && h("button", { className: "lock", onclick: lockNow }, "Lock")
    )),
    { dashboard, clients: clientList, reviews, settings, calendar: calendarScreen }[S.view]()
  );
}
var monthOf = (m) => {
  const year = today.getFullYear() + (m < today.getMonth() ? 1 : 0);
  return { year, list: clients.filter((c) => c.p.ok && c.p.month === m + 1).sort((a, b) => a.p.day - b.p.day || a.name.localeCompare(b.name)) };
};
function dashboard() {
  const m = S.month, { year, list } = monthOf(m), counts = MONTHS.map((_, i2) => monthOf(i2).list.length), max2 = Math.max(1, ...counts);
  const thisMonth = m === today.getMonth(), t0 = today.getDate();
  const todays = thisMonth ? list.filter((c) => c.next.days === 0) : [];
  const soon = clients.filter((c) => c.next && c.next.days <= 7).length, check = clients.filter((c) => c.problem).length;
  const go = (filter) => () => {
    S.view = "clients";
    S.filter = filter;
    S.q = "";
    main();
    scrollTo(0, 0);
  };
  const setMonth = (i2) => {
    S.month = i2;
    main();
    document.getElementById("month-" + i2)?.focus({ preventScroll: true });
  };
  const row = (c) => {
    const date = birthdayIn(c.p, year), past = thisMonth && date.getDate() < t0;
    return h("li", { className: (past ? "past " : "") + (thisMonth && c.next.days === 0 ? "today" : "") }, h(
      "button",
      { onclick: () => details(c) },
      h("b", { className: "day" }, c.p.day),
      h("span", { className: "who" }, h("strong", {}, c.name), h("span", {}, `${dateText(date, { weekday: "long" })}, ${past ? "turned" : "turns"} ${year - c.p.year}`)),
      thisMonth && h("span", { className: "when" }, past ? "Passed" : when(c.next.days))
    ));
  };
  const tile = (n, label, onclick) => h(onclick ? "button" : "div", { className: "tile", onclick }, h("b", {}, n.toLocaleString("en")), h("span", {}, label));
  return h(
    "main",
    {},
    S.sample && h("p", { className: "sample" }, h("span", { className: "wrap" }, "These are made-up sample clients.", !DEMO && h("button", { onclick: () => {
      S.sample = false;
      S.data = null;
      boot();
    } }, "Leave the sample"))),
    h("section", { className: "hero" }, h(
      "div",
      { className: "wrap" },
      h(
        "div",
        { className: "headline" },
        h("h1", {}, `${plural(list.length, "birthday")} in ${MONTHS[m]}`),
        h("p", {}, todays.length ? `Today: ${todays.map((c) => c.name).join(", ")}` : thisMonth ? "No birthdays today" : String(year))
      ),
      h("div", { className: "months", role: "group", "aria-label": "Birthdays in each month" }, MONTHS.map((name, i2) => h("button", {
        id: "month-" + i2,
        "aria-pressed": i2 === m ? "true" : "false",
        "aria-label": `${name}, ${plural(counts[i2], "birthday")}`,
        onclick: () => setMonth(i2)
      }, h("span", { className: "col" }, h("b", {}, counts[i2]), h("i", { style: { height: `${counts[i2] / max2 * 100}%` } })), h("span", { className: "m" }, name.slice(0, 3)))))
    )),
    h(
      "div",
      { className: "wrap split" },
      h(
        "section",
        { className: "list" },
        h("h2", {}, `${MONTHS[m]} ${year}`),
        list.length ? h("ol", { className: "birthdays" }, list.map(row)) : h("p", { className: "note" }, "No client has a birthday in this month."),
        !thisMonth && h("button", { className: "quiet", onclick: () => setMonth(today.getMonth()) }, `Back to ${MONTHS[today.getMonth()]}`)
      ),
      h(
        "div",
        { className: "stats" },
        h(
          "div",
          { className: "tiles" },
          tile(clients.length, "Clients", go("all")),
          tile(soon, "Birthdays in the next 7 days", go("week")),
          tile(check, "IDs to check", go("check")),
          S.data.review.start && tile(policies.filter((x2) => x2.state === "due").length, "Policies to review", () => {
            S.view = "reviews";
            S.due = "due";
            main();
            scrollTo(0, 0);
          })
        ),
        ageChart(),
        breakdown()
      )
    )
  );
}
function bars(rows) {
  const max2 = Math.max(1, ...rows.map((r) => r[1])), total = rows.reduce((n, r) => n + r[1], 0) || 1;
  return h("dl", { className: "bars" }, rows.map(([label, n]) => h(
    "div",
    { title: `${label}: ${n} (${Math.round(n / total * 100)}%)` },
    h("dt", {}, label),
    h("dd", {}, h("i", { style: { width: `${n / max2 * 100}%` } }), h("b", {}, n.toLocaleString("en")))
  )));
}
function ageChart() {
  const bins = [["Under 18", 0, 17], ["18 to 29", 18, 29], ["30 to 39", 30, 39], ["40 to 49", 40, 49], ["50 to 59", 50, 59], ["60 to 69", 60, 69], ["70 and over", 70, 200]];
  const aged = clients.filter((c) => c.p.ok);
  return h(
    "section",
    {},
    h("h2", {}, "Age"),
    aged.length > 0 && h("p", { className: "note" }, `Average age ${Math.round(aged.reduce((n, c) => n + c.age, 0) / aged.length)}`),
    bars(bins.map(([l, a, b]) => [l, aged.filter((c) => c.age >= a && c.age <= b).length]))
  );
}
function breakdown() {
  const { columns, rows, map } = S.data, groups = { Gender: (c) => c.p.gender || "Unknown", Birthplace: (c) => c.p.birthplace || "Unknown" };
  columns.forEach((col, i2) => {
    if (col.mode !== "show" || i2 === map.id || i2 === map.name) return;
    const distinct = new Set(rows.map((r) => r[i2].toLowerCase())).size;
    if (distinct > 1 && distinct <= 25 && distinct <= rows.length / 2) groups[`${col.name} `] = (c) => valuesOf(c, i2).map((v) => v || "Blank");
  });
  if (!groups[S.by]) S.by = "Gender";
  const tally = /* @__PURE__ */ new Map();
  clients.forEach((c) => {
    for (const v of [groups[S.by](c)].flat()) {
      const k = v.toLowerCase(), e = tally.get(k) || [v, 0];
      e[1]++;
      tally.set(k, e);
    }
  });
  const several = clients.some((c) => Array.isArray(groups[S.by](c)) && groups[S.by](c).length > 1);
  let out = [...tally.values()].sort((a, b) => b[1] - a[1]);
  if (out.length > 9) out = [...out.slice(0, 8), ["All others", out.slice(8).reduce((n, r) => n + r[1], 0)]];
  return h(
    "section",
    {},
    h("h2", {}, "Clients by group"),
    field("Group by", select("group-by", Object.keys(groups).map((g) => [g, g.trim()]), S.by, (v) => {
      S.by = v;
      main();
      document.getElementById("group-by").focus({ preventScroll: true });
    })),
    bars(out),
    several && h("p", { className: "note" }, "A client with more than one of these is counted in each.")
  );
}
function clientList() {
  const results = h("div");
  const draw = () => {
    const q = S.q.trim().toLowerCase(), digits = q.replace(/\D/g, "");
    const visible = S.data.columns.map((c, i2) => c.mode === "show" ? i2 : -1).filter((i2) => i2 >= 0);
    let list = clients.filter((c) => (S.filter === "all" || (S.filter === "week" ? c.next?.days <= 7 : c.problem)) && (!q || visible.some((i2) => c.rows.some((r) => r[i2].toLowerCase().includes(q))) || digits.length >= 4 && /^[\d\s-]+$/.test(q) && c.p.id?.includes(digits)));
    const byName = (a, b) => a.name.localeCompare(b.name);
    list.sort(S.sort === "name" ? byName : (a, b) => (a.next?.days ?? 999) - (b.next?.days ?? 999) || byName(a, b));
    results.replaceChildren(
      h("p", { className: "note", role: "status" }, plural(list.length, "client")),
      h("ul", { className: "clients" }, list.slice(0, S.limit).map((c) => h("li", {}, h(
        "button",
        { onclick: () => details(c) },
        h("span", { className: "who" }, h("strong", {}, c.name), h("span", {}, S.filter === "check" ? c.problem : c.p.ok ? `${c.p.day} ${MONTHS[c.p.month - 1]}, age ${c.age}${c.rows.length > 1 ? `, ${c.rows.length} records` : ""}` : c.problem)),
        c.next && h("span", { className: "when" }, when(c.next.days))
      )))),
      list.length > S.limit && h("button", { className: "quiet", onclick: () => {
        S.limit += 200;
        draw();
      } }, "Show more")
    );
  };
  S.limit = 100;
  draw();
  return h(
    "main",
    { className: "wrap page" },
    h("h1", {}, "Clients"),
    h(
      "div",
      { className: "filters" },
      field("Search", h("input", { id: "search", type: "search", value: S.q, autocomplete: "off", oninput: (e) => {
        S.q = e.target.value;
        draw();
      } })),
      field("Show", select("filter", [["all", "All clients"], ["week", "Birthday in the next 7 days"], ["check", "IDs to check"]], S.filter, (v) => {
        S.filter = v;
        draw();
      })),
      field("Sort by", select("sort", [["name", "Name"], ["next", "Next birthday"]], S.sort, (v) => {
        S.sort = v;
        draw();
      }))
    ),
    results
  );
}
var running = (x2) => x2.years < 1 ? "Running for less than a year" : `Running for ${plural(x2.years, "year")}`;
var shortDate = (d) => dateText(d, { day: "numeric", month: "short", year: "numeric" });
var nameFor = (c) => S.data.calendar?.[`${c.p.id} ${c.name}`]?.name ?? givenName(c.name).name;
async function setMark(x2, status) {
  const now = /* @__PURE__ */ new Date();
  S.data.review.marks[x2.key] = { status, on: markedOn(now), at: +now };
  compute();
  try {
    await persist();
  } catch {
    toast("This mark could not be saved on this device.");
  }
}
function reviews() {
  const { columns, review } = S.data;
  if (!review.start) return h(
    "main",
    { className: "wrap page" },
    h("h1", {}, "Policies to review"),
    h("p", {}, "No policy start date column was recognised. If your list has one, choose it here."),
    reviewColumns(),
    h("p", { className: "note" }, "If it is missing from the list, add it to your Excel file or open the file again and do not leave that column out.")
  );
  const groups = [["due", "Due now"], ["soon", "Due in the next 90 days"], ["contacted", "Contacted"], ["closed", "Upgraded or not interested"], ["later", "Not due yet"], ["unknown", "Start date missing or unclear"]];
  const step = (by, sign, label) => {
    const years = review.years + by, id = by > 0 ? "years-more" : "years-less";
    return h("button", { id, className: "quiet", "aria-label": label, disabled: years < 1 || years > 30, onclick: () => {
      review.years = years;
      saveReview();
      document.getElementById(id).focus({ preventScroll: true });
    } }, sign);
  };
  const count = (id) => policies.filter((x2) => x2.state === id).length;
  if (!groups.some(([id]) => id === S.due)) S.due = "due";
  const list = policies.filter((x2) => x2.state === S.due), max2 = S.limit;
  const right = (x2) => x2.state === "due" ? x2.days === 0 ? "Due today" : `Due ${shortDate(x2.due)}` : x2.state === "soon" ? when(x2.days) : x2.mark ? `${STATUS[x2.mark.status]}` : x2.due ? shortDate(x2.due) : "";
  return h(
    "main",
    { className: "wrap page" },
    h("h1", {}, "Policies to review"),
    h(
      "div",
      { className: "stepper", role: "group", "aria-label": "Years before a review" },
      h("span", {}, "Running for at least"),
      step(-1, "\u2212", "One year less"),
      h("output", { "aria-live": "polite" }, plural(review.years, "year")),
      step(1, "+", "One year more")
    ),
    field("Show", select("due", groups.map(([id, label]) => [id, `${label} (${count(id)})`]), S.due, (v) => {
      S.due = v;
      S.limit = 100;
      main();
      document.getElementById("due").focus({ preventScroll: true });
    })),
    list.length ? h("ul", { className: "clients" }, list.slice(0, max2).map((x2) => h("li", {}, h(
      "button",
      { onclick: () => details(x2.client) },
      h("span", { className: "who" }, h("strong", {}, x2.client.name), h("span", {}, [x2.plan, x2.start ? x2.plan ? running(x2).toLowerCase() : running(x2) : x2.row[columns.findIndex((c) => c.name === review.start)] || "No start date"].filter(Boolean).join(", "))),
      h("span", { className: "when" }, right(x2))
    )))) : h("p", { className: "note" }, "No policies here."),
    list.length > max2 && h("button", { className: "quiet", onclick: () => {
      S.limit += 200;
      main();
    } }, "Show more")
  );
}
var saveReview = async () => {
  compute();
  main();
  await persist();
};
function reviewColumns() {
  const { columns, map, review } = S.data, names = columns.filter((_, i2) => i2 !== map.id && i2 !== map.name).map((c) => c.name);
  const pick = (key, label) => field(label, select("review-" + key, [["", "None"], ...names.map((n) => [n, n])], review[key], (v) => {
    review[key] = v;
    saveReview();
  }));
  return h("div", { className: "fields" }, pick("start", "Policy start date column"), pick("plan", "Plan type column"));
}
function reviewSettings() {
  const { review } = S.data;
  return h(
    "section",
    { className: "block" },
    h("h2", {}, "Policy reviews"),
    field("A policy is due for review after", select("review-years", Array.from({ length: 30 }, (_, i2) => [i2 + 1, plural(i2 + 1, "year")]), review.years, (v) => {
      review.years = +v;
      saveReview();
    })),
    reviewColumns(),
    field("Message to copy", h("textarea", { id: "review-message", rows: "4", onchange: (e) => {
      review.message = e.target.value.trim() || MESSAGE;
      e.target.value = review.message;
      persist();
    } }, review.message), "{name}, {plan} and {years} are filled in for each policy.")
  );
}
function details(c) {
  const { columns, map } = S.data;
  const said = h("p", { className: "said", role: "status" });
  const copyButton = (label, text) => {
    const b = h("button", { className: "copy", "aria-label": `Copy ${label}`, title: `Copy ${label}`, onclick: async () => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        said.textContent = "This browser blocked copying. Press and hold the text to copy it.";
        return;
      }
      said.textContent = `${label} copied`;
      b.classList.add("done");
      clearTimeout(b.timer);
      b.timer = setTimeout(() => b.classList.remove("done"), 2e3);
      clearTimeout(said.timer);
      said.timer = setTimeout(() => {
        said.textContent = "";
      }, 2e3);
    } }, h("i", { "aria-hidden": "true" }));
    return b;
  };
  const line = (k, v, copy) => h("div", {}, h("dt", {}, k), h("dd", {}, v), copy && copyButton(k, copy));
  const covered = (value2) => {
    const text = h("span", {}, "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"), b = h("button", { className: "quiet small", onclick: () => {
      const open2 = b.textContent === "Hide";
      text.textContent = open2 ? "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" : value2;
      b.textContent = open2 ? "Show" : "Hide";
    } }, "Show");
    return h("span", { className: "covered" }, text, b);
  };
  const phone = (v) => /^[13-9]\d{7,9}$/.test(v) ? "0" + v : v;
  const copyText = (i2, row) => i2 === map.id && c.p.ok ? c.p.id : i2 === map.phone ? phone(row[i2]) : row[i2];
  const value = (col, i2, row) => {
    let v = row[i2];
    if (!v) return h("span", { className: "note" }, "Blank");
    if (i2 === map.id && c.p.ok) v = formatId(c.p.id);
    if (i2 === map.phone) {
      v = phone(v);
      if (col.mode === "show") return h("a", { href: "tel:" + v.replace(/[^\d+]/g, "") }, v);
    }
    return col.mode === "mask" ? covered(v) : v;
  };
  const differs = (i2) => i2 !== map.id && i2 !== map.name && valuesOf(c, i2).length > 1;
  const born = c.p.ok && `${c.p.day} ${MONTHS[c.p.month - 1]} ${c.p.year}`;
  let marked = false;
  const mine = policies.filter((x2) => x2.client === c && x2.start);
  const reviewPart = (x2, n) => h(
    "section",
    { className: "policy" },
    h("h3", {}, x2.plan || `Policy ${n + 1}`),
    h("p", {}, `${running(x2)}, since ${shortDate(x2.start)}. ${x2.days <= 0 && !x2.mark ? "Due for review." : x2.state === "contacted" ? `Contacted on ${shortDate(new Date(x2.mark.at))}.` : `Next review ${shortDate(x2.due)}.`}`),
    h(
      "div",
      { className: "mark-row" },
      field("Status", select("mark-" + n, [["none", "Not contacted"], ...Object.entries(STATUS)], x2.mark?.status || "none", (v) => {
        marked = true;
        setMark(x2, v);
      })),
      h("div", { className: "message" }, h("span", {}, "Message"), copyButton("Message", fillMessage(S.data.review.message, { name: nameFor(c), plan: x2.plan, years: x2.years })))
    )
  );
  const d = dialog(c.name, h(
    "div",
    {},
    said,
    c.p.ok && h(
      "div",
      { className: "birthday" },
      h("b", {}, born),
      h("span", {}, c.next.days === 0 ? `Turns ${c.next.turns} today` : `Turns ${c.next.turns} on ${dateText(c.next.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} (${when(c.next.days).toLowerCase()})`)
    ),
    c.problem && h("p", { className: "warn" }, h("strong", {}, "Check this ID: "), c.problem),
    h(
      "dl",
      { className: "facts" },
      line(columns[map.name].name, c.name, c.name),
      born && line("Date of birth (from ID)", born, born),
      columns.map((col, i2) => i2 !== map.name && !differs(i2) && line(col.name, value(col, i2, c.rows[0]), copyText(i2, c.rows[0]))),
      c.p.ok && [line("Gender (from ID)", c.p.gender), line("Birthplace (from ID)", c.p.birthplace)]
    ),
    c.rows.length > 1 && [
      h("p", { className: "note" }, `Merged from ${c.rows.length} rows in your Excel file.${columns.some((_, i2) => differs(i2)) ? " What differs is listed for each record." : " They are identical."}`),
      columns.some((_, i2) => differs(i2)) && c.rows.map((r, n) => h("section", {}, h("h3", {}, `Record ${n + 1}`), h("dl", { className: "facts" }, columns.map((col, i2) => differs(i2) && line(col.name, value(col, i2, r), copyText(i2, r))))))
    ],
    mine.length > 0 && h("section", { className: "policies" }, h("h2", {}, "Policy review"), mine.map(reviewPart))
  ), "client");
  d.addEventListener("close", () => {
    if (marked && S.data) main();
  });
}
function settings() {
  const err2 = errorBox();
  const block = (title, text, ...actions) => h("section", { className: "block" }, h("h2", {}, title), h("p", {}, text), h("div", { className: "actions" }, actions));
  if (S.sample) return h(
    "main",
    { className: "wrap page" },
    h("h1", {}, "Settings"),
    block(
      "Sample mode",
      DEMO ? "This preview only holds made-up clients and cannot open files. The installed app has the settings for replacing the client list, saving an encrypted copy to Google Drive, changing the passphrase and automatic locking." : "Leave the sample to open your own client list.",
      !DEMO && h("button", { className: "primary", onclick: () => {
        S.sample = false;
        S.data = null;
        boot();
      } }, "Leave the sample")
    ),
    themePicker()
  );
  return h(
    "main",
    { className: "wrap page" },
    h("h1", {}, "Settings"),
    block(
      "Encrypted copy in Google Drive",
      `This list was saved ${dateText(new Date(S.savedAt || Date.now()))}. Save the encrypted copy to your Google Drive, then open it from Drive on your other device with the same passphrase.`,
      h("button", { className: "primary", onclick: shareCopy }, "Save encrypted copy"),
      fileButton("Open copy from Drive", (f) => openFile(f, err2), "quiet")
    ),
    block("Client list", `${plural(clients.length, "client")} from ${S.data.source}. When your Excel file changes, open it here to replace the list.`, fileButton("Open updated Excel file", (f) => openFile(f, err2), "quiet")),
    err2,
    block("Birthdays in your calendar", "Make a calendar file so birthdays show in your calendar and its widget. It holds only given names, days and months.", h("button", { className: "quiet", onclick: () => {
      S.view = "calendar";
      main();
      scrollTo(0, 0);
    } }, "Add birthdays to calendar")),
    h(
      "section",
      { className: "block" },
      h("h2", {}, "Automatic lock"),
      field("Lock when not used for", select("autolock", [[1, "1 minute"], [3, "3 minutes"], [10, "10 minutes"], [0, "Never on this device"]], S.autoLock, (v) => v === "0" ? neverLock() : setAutoLock(+v))),
      h("p", { className: "note" }, S.autoLock === 0 ? "Anyone who can open this unlocked device can open your client list. Tap Lock at the top to ask for the passphrase next time." : "It also locks one minute after you switch to another app. This choice applies to this device only.")
    ),
    S.data.review && reviewSettings(),
    themePicker(),
    block("Passphrase", "After a change, save a new encrypted copy to Google Drive and delete the old copies there, because they still open with the old passphrase.", h("button", { className: "quiet", onclick: changePassphrase }, "Change passphrase")),
    block("Remove from this device", "Erases the encrypted list from this device only.", h("button", { className: "danger", onclick: eraseDialog }, "Erase"))
  );
}
function calendarScreen() {
  const saved = S.data.calendar ||= {};
  const people = clients.filter((c) => c.p.ok).map((c) => {
    const key = `${c.p.id} ${c.name}`, old = saved[key], guess = givenName(c.name);
    return { c, key, name: old?.name ?? guess.name, guess: guess.name, sure: guess.sure || old?.name !== void 0, on: !old?.off };
  }).sort((a, b) => a.sure - b.sure || a.c.name.localeCompare(b.c.name));
  const unsure = people.filter((x2) => !x2.sure).length, err2 = errorBox();
  const count = h("p", { className: "note", role: "status" }), boxes = [];
  const update = () => {
    count.textContent = `${plural(people.filter((x2) => x2.on).length, "client")} selected`;
  };
  const setAll = (test) => {
    people.forEach((x2, i2) => {
      x2.on = test(x2);
      boxes[i2].checked = x2.on;
    });
    update();
  };
  const rows = people.map((x2, i2) => h(
    "li",
    {},
    boxes[i2] = h("input", { type: "checkbox", checked: x2.on, "aria-label": `Include ${x2.c.name}`, onchange: (e) => {
      x2.on = e.target.checked;
      update();
    } }),
    h("span", { className: "who" }, h("span", {}, x2.c.name), !x2.sure && h("strong", { className: "check" }, "Check this name")),
    h("input", { type: "text", value: x2.name, autocomplete: "off", "aria-label": `Given name of ${x2.c.name}`, oninput: (e) => {
      x2.name = e.target.value;
    } })
  ));
  const go = h("button", { className: "primary", onclick: async () => {
    const chosen = people.filter((x2) => x2.on);
    err2.textContent = !chosen.length ? "Select at least one client." : chosen.some((x2) => !x2.name.trim()) ? "One of the selected clients has no name. Type one or untick that client." : "";
    if (err2.textContent) return;
    for (const x2 of people) {
      const e = saved[x2.key] ||= { uid: crypto.randomUUID() };
      x2.on ? delete e.off : e.off = true;
      if (x2.name.trim() && (x2.name.trim() !== x2.guess || !x2.sure)) e.name = x2.name.trim();
      else if (x2.name.trim() === x2.guess) delete e.name;
    }
    const file = new File([toIcs(chosen.map((x2) => ({ uid: saved[x2.key].uid, name: x2.name.trim(), p: x2.c.p })), S.reminder)], "client-birthdays.ics", { type: "text/calendar" });
    await persist();
    await saveFile(file, "Calendar file downloaded. Import it into your calendar.");
  } }, "Make calendar file");
  update();
  return h(
    "main",
    { className: "wrap page" },
    h("h1", {}, "Add birthdays to calendar"),
    h("p", {}, "Only the names below, with the day and month, go into the file. ID numbers, birth years and everything else stay in this app. The file is not encrypted."),
    unsure > 0 && h("p", { className: "warn" }, `${plural(unsure, "name")} did not match a known pattern. ${unsure === 1 ? "It is" : "They are"} listed first, so please check ${unsure === 1 ? "it" : "them"}.`),
    h("div", { className: "filters" }, field("Remind me", select("reminder", [["day", "On the day, 9 am"], ["before", "The day before, 9 am"], ["none", "No reminder"]], S.reminder, (v) => {
      S.reminder = v;
    }))),
    h("div", { className: "actions" }, go, h("button", { className: "quiet", onclick: () => setAll(() => true) }, "Select all"), h("button", { className: "quiet", onclick: () => setAll(() => false) }, "Select none")),
    err2,
    count,
    h("ul", { className: "names" }, rows)
  );
}
async function setAutoLock(minutes) {
  S.autoLock = minutes;
  touch();
  await rememberDevice();
  main();
}
function neverLock() {
  const d = dialog("Never lock on this device?", h(
    "div",
    {},
    h("p", {}, "The app will open straight to your client list, even after your phone restarts. Your device's own screen lock becomes the only protection on this device."),
    h("p", {}, "Do not use this on a shared computer or a device without a screen lock. The copy in Google Drive stays encrypted."),
    h("div", { className: "actions" }, h("button", { className: "primary", onclick: async () => {
      await setAutoLock(0);
      d.close();
    } }, "Never lock"))
  ));
  d.addEventListener("close", main);
}
async function shareCopy() {
  const record = await loadRecord(), name = `client-birthdays-vault-${record.savedAt.slice(0, 10)}.txt`;
  const file = new File([JSON.stringify(record)], name, { type: "text/plain" });
  await saveFile(file, "Encrypted copy downloaded. Upload it to your Google Drive.");
}
async function saveFile(file, done) {
  if (navigator.canShare?.({ files: [file] })) {
    picking = true;
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    } finally {
      picking = false;
    }
  }
  const url = URL.createObjectURL(file);
  h("a", { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 6e4);
  toast(done);
}
function changePassphrase() {
  const old = secretInput("old-pass", "current-password");
  const d = dialog("Change passphrase", h("div", {}, field("Current passphrase", old), newPassphraseForm("Change passphrase", async (pass, err2) => {
    try {
      await open(await loadRecord(), old.value);
    } catch {
      err2.textContent = "The current passphrase is not right.";
      return;
    }
    S.lock = await newLock(pass);
    await persist();
    await rememberDevice();
    d.close();
    main();
    toast("Passphrase changed. Save a new encrypted copy to Google Drive.");
  })));
}
async function boot() {
  if (DEMO) return startSample();
  if (self !== top) return gate("Client birthdays", h("p", {}, "For your safety, this app does not run inside another page."));
  let record = null;
  try {
    record = await loadRecord();
  } catch {
    return gate("Client birthdays", h("p", {}, "This browser is blocking storage. Turn off private browsing and open the app again."));
  }
  if (!record) return welcome();
  try {
    const device = await loadDevice();
    S.autoLock = device?.autoLock ?? null;
    if (device?.autoLock === 0 && device.lock?.salt === record.salt) {
      S.data = await openWith(record, device.lock);
      S.lock = device.lock;
      S.savedAt = record.savedAt;
      return start();
    }
  } catch {
    S.data = S.lock = null;
  }
  unlockScreen(record);
}
if (!DEMO && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
paintFrame();
boot();
