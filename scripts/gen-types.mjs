import modelina from '@asyncapi/modelina';
import { XMLParser } from 'fast-xml-parser';
import XMLBuilder from 'fast-xml-builder';
import fs from 'node:fs';
import path from 'node:path';

const {
  TypeScriptFileGenerator,
  TypeScriptDefaultConstraints,
  typeScriptDefaultPropertyKeyConstraints,
  typeScriptDefaultModelNameConstraints,
  typeScriptDefaultEnumKeyConstraints,
} = modelina;

const xsdDir = 'xsd';
const outRoot = 'src/generated';

// Per-XSD overrides for fields whose XSD declaration disagrees with the docs.
const overrides = {
  shipment: { numericAttrs: ['qty'] },
  rateshipmentresponse: { numericAttrs: ['rate'] },
};

const xmlOptions = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  preserveOrder: true,
  parseAttributeValue: false,
  trimValues: true,
  commentPropName: '#comment',
};

const numericBases = new Set([
  'xs:decimal',
  'xs:integer',
  'xs:int',
  'xs:long',
  'xs:short',
  'xs:byte',
  'xs:float',
  'xs:double',
]);

function extractEnumComment(enumerationNode) {
  const children = enumerationNode['xs:enumeration'];
  if (!Array.isArray(children)) return null;
  for (const child of children) {
    if ('#comment' in child) {
      const arr = child['#comment'];
      if (Array.isArray(arr) && arr.length > 0 && arr[0]['#text']) {
        return String(arr[0]['#text']).trim();
      }
    }
  }
  return null;
}

function liftInlineEnumerations(xsdString) {
  const parser = new XMLParser(xmlOptions);
  const ast = parser.parse(xsdString);

  const schemaNode = ast.find((n) => 'xs:schema' in n);
  if (!schemaNode) throw new Error('No xs:schema element found');
  const schemaChildren = schemaNode['xs:schema'];
  const liftedTypes = new Map();
  const commentMap = new Map();
  const numericAttrs = new Set();
  const maxLengths = new Map();
  const optionalElements = new Set();

  function getTag(item) {
    return Object.keys(item).find((k) => k !== ':@' && k !== '#comment');
  }

  function valuesKey(enums) {
    return enums.map((e) => e[':@']?.['@_value']).join('|');
  }

  function makeTypeName(base, valuesSig) {
    const cap = base.charAt(0).toUpperCase() + base.slice(1) + 'Type';
    if (!liftedTypes.has(cap)) return cap;
    if (liftedTypes.get(cap).sig === valuesSig) return cap;
    let i = 2;
    while (liftedTypes.has(`${cap}${i}`) && liftedTypes.get(`${cap}${i}`).sig !== valuesSig) i++;
    return `${cap}${i}`;
  }

  function visit(nodes) {
    if (!Array.isArray(nodes)) return;
    for (const item of nodes) {
      const tag = getTag(item);
      if (!tag) continue;
      const children = item[tag];

      if (tag === 'xs:attribute') {
        const attrName = item[':@']?.['@_name'];
        const declaredType = item[':@']?.['@_type'];
        if (attrName && declaredType && numericBases.has(declaredType)) {
          numericAttrs.add(attrName);
        }
      }

      if (tag === 'xs:element') {
        const elementName = item[':@']?.['@_name'];
        const minOccurs = item[':@']?.['@_minOccurs'];
        if (elementName && minOccurs === '0') {
          optionalElements.add(elementName);
        }
      }

      if (tag === 'xs:attribute' && Array.isArray(children)) {
        const stIdx = children.findIndex((c) => 'xs:simpleType' in c);
        if (stIdx !== -1) {
          const simpleTypeNode = children[stIdx];
          const restrictionWrapper = simpleTypeNode['xs:simpleType'].find(
            (c) => 'xs:restriction' in c,
          );
          if (restrictionWrapper) {
            const restrictionChildren = restrictionWrapper['xs:restriction'];
            const restrictionBase = restrictionWrapper[':@']?.['@_base'];
            const attrName = item[':@']?.['@_name'];
            if (restrictionBase && numericBases.has(restrictionBase) && attrName) {
              numericAttrs.add(attrName);
            }
            if (attrName && !maxLengths.has(attrName)) {
              const maxLenNode = restrictionChildren.find((c) => 'xs:maxLength' in c);
              const maxLenValue = maxLenNode?.[':@']?.['@_value'];
              if (maxLenValue) maxLengths.set(attrName, Number(maxLenValue));
            }
            const enums = restrictionChildren.filter((c) => 'xs:enumeration' in c);
            if (enums.length > 0) {
              const enumAttrName = attrName || 'anon';
              const sig = valuesKey(enums);
              let typeName;
              for (const [name, info] of liftedTypes) {
                if (info.sig === sig) {
                  typeName = name;
                  break;
                }
              }
              if (!typeName) {
                typeName = makeTypeName(enumAttrName, sig);
                liftedTypes.set(typeName, { sig, node: simpleTypeNode });
                const comments = new Map();
                for (const enumNode of enums) {
                  const value = enumNode[':@']?.['@_value'];
                  const comment = extractEnumComment(enumNode);
                  if (value && comment) comments.set(value, comment);
                }
                if (comments.size > 0) commentMap.set(typeName, comments);
              }
              children.splice(stIdx, 1);
              item[':@'] = { ...(item[':@'] || {}), '@_type': typeName };
            }
          }
        }
      }

      if (Array.isArray(children)) visit(children);
    }
  }

  visit(schemaChildren);

  for (const [name, info] of liftedTypes) {
    schemaChildren.push({
      'xs:simpleType': info.node['xs:simpleType'],
      ':@': { '@_name': name },
    });
  }

  const builder = new XMLBuilder({ ...xmlOptions, format: true, indentBy: '  ' });
  return {
    xml: builder.build(ast),
    liftedCount: liftedTypes.size,
    commentMap,
    numericAttrs,
    maxLengths,
    optionalElements,
  };
}

function collectAttrTypeMap(xsdString) {
  const parser = new XMLParser(xmlOptions);
  const ast = parser.parse(xsdString);
  const map = new Map();

  function visit(nodes) {
    if (!Array.isArray(nodes)) return;
    for (const item of nodes) {
      const tag = Object.keys(item).find((k) => k !== ':@' && k !== '#comment');
      if (!tag) continue;
      if (tag === 'xs:attribute') {
        const attrs = item[':@'] || {};
        const name = attrs['@_name'];
        const type = attrs['@_type'];
        if (name && type && !type.startsWith('xs:')) {
          map.set(name, type);
        }
      }
      const children = item[tag];
      if (Array.isArray(children)) visit(children);
    }
  }

  visit(ast);
  return map;
}

function buildGenerator() {
  return new TypeScriptFileGenerator({
    modelType: 'interface',
    enumType: 'enum',
    constraints: {
      ...TypeScriptDefaultConstraints,
      propertyKey: typeScriptDefaultPropertyKeyConstraints({
        NO_RESERVED_KEYWORDS: (value) => value,
      }),
      modelName: typeScriptDefaultModelNameConstraints({
        NO_RESERVED_KEYWORDS: (value) => value,
      }),
      enumKey: typeScriptDefaultEnumKeyConstraints({
        NAMING_FORMATTER: (value) => value,
      }),
    },
  });
}

async function generateForXsd(xsdPath) {
  const baseName = path.basename(xsdPath, '.xsd');
  const transformedPath = path.join(xsdDir, `${baseName}.post-process.xsd`);
  const outDir = path.join(outRoot, baseName);

  const original = fs.readFileSync(xsdPath, 'utf8');
  const { xml: transformed, liftedCount, commentMap, numericAttrs, maxLengths, optionalElements } =
    liftInlineEnumerations(original);
  fs.writeFileSync(transformedPath, transformed);

  const xsdOverrides = overrides[baseName];
  if (xsdOverrides?.numericAttrs) {
    for (const name of xsdOverrides.numericAttrs) numericAttrs.add(name);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const generator = buildGenerator();
  const models = await generator.generateToFiles(transformed, outDir, {}, true);

  if (models.length === 0) {
    console.warn(`  ${baseName}: 0 models generated (XSD may be empty or unsupported)`);
    return;
  }

  const attrTypeMap = collectAttrTypeMap(transformed);

  const files = fs.readdirSync(outDir);
  const enumNames = new Set();
  for (const file of files) {
    const content = fs.readFileSync(path.join(outDir, file), 'utf8');
    const m = content.match(/^\s*enum (\w+) \{/m);
    if (m) enumNames.add(m[1]);
  }
  if (enumNames.size > 0) console.log(`    enums: ${[...enumNames].join(', ')}`);

  for (const file of files) {
    const filePath = path.join(outDir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    content = content.replace(/from '(\.\.?\/[^']+?)'/g, "from '$1.js'");
    content = content.replace(/(\??: )boolean(;)/g, '$1boolean | "1"$2');

    const typeName = path.basename(file, '.ts');
    const comments = commentMap.get(typeName);
    if (comments) {
      content = content.replace(/^(\s*)(\w+) = "([^"]+)",?$/gm, (line, indent, member, value) => {
        const comment = comments.get(value);
        if (!comment) return line;
        return `${indent}/** ${comment} */\n${line}`;
      });
    }

    const enumMatch = content.match(/^\s*enum (\w+) \{\n([\s\S]*?)\n\}\nexport default \1;\s*$/m);
    if (enumMatch) {
      const name = enumMatch[1];
      const members = [];
      let pendingDoc = null;
      for (const line of enumMatch[2].split('\n')) {
        const docMatch = line.match(/^\s+\/\*\* (.*?) \*\/$/);
        if (docMatch) {
          pendingDoc = docMatch[1];
          continue;
        }
        const memberMatch = line.match(/^(\s+)(\w+) = "([^"]+)",?$/);
        if (memberMatch) {
          members.push({
            doc: pendingDoc,
            indent: memberMatch[1],
            key: memberMatch[2],
            value: memberMatch[3],
          });
          pendingDoc = null;
        }
      }
      const constLines = [];
      const unionLines = [];
      for (const { doc, indent, key, value } of members) {
        if (doc) {
          constLines.push(`${indent}/** ${doc} */`);
          unionLines.push(`${indent}/** ${doc} */`);
        }
        constLines.push(`${indent}${key}: "${value}",`);
        unionLines.push(`${indent}| "${value}"`);
      }
      content = `export const ${name} = {\n${constLines.join('\n')}\n} as const;\n\nexport type ${name} =\n${unionLines.join('\n')};\n`;
      fs.writeFileSync(filePath, content);
      continue;
    }

    const importsToAdd = new Set();
    content = content.replace(/^(\s*)(\w+)(\??): string;/gm, (line, indent, propName, optional) => {
      const customType = attrTypeMap.get(propName);
      if (customType) {
        importsToAdd.add(customType);
        return `${indent}${propName}${optional}: ${customType};`;
      }
      if (numericAttrs.has(propName)) {
        return `${indent}${propName}${optional}: number | string;`;
      }
      return line;
    });

    if (importsToAdd.size > 0) {
      const importLines = [...importsToAdd]
        .map((t) =>
          enumNames.has(t) ? `import { ${t} } from './${t}.js';` : `import ${t} from './${t}.js';`,
        )
        .join('\n');
      content = importLines + '\n' + content;
    }

    content = content.replace(/^(\s+)(\w+): ([^;]+);$/gm, (line, indent, propName, type) => {
      if (!optionalElements.has(propName)) return line;
      return `${indent}${propName}?: ${type};`;
    });

    content = content.replace(/^(\s+)(\w+)\??: [^;]+;$/gm, (line, indent, propName) => {
      const maxLen = maxLengths.get(propName);
      if (!maxLen) return line;
      return `${indent}/** @maxLength ${maxLen} */\n${line}`;
    });

    fs.writeFileSync(filePath, content);
  }

  console.log(
    `  ${baseName}: ${models.length} types, ${liftedCount} enum(s) lifted -> ${outDir}`,
  );
}

const requested = process.argv[2];
const xsdFiles = requested
  ? [requested]
  : fs
      .readdirSync(xsdDir)
      .filter((f) => f.endsWith('.xsd') && !f.endsWith('.post-process.xsd'))
      .map((f) => path.join(xsdDir, f));

console.log(`Generating types for ${xsdFiles.length} XSD file(s)...`);
for (const xsdPath of xsdFiles) {
  await generateForXsd(xsdPath);
}
console.log('Done.');
