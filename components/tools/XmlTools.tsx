'use client';

import { useMemo, useState } from 'react';
import { parseJson } from '@/lib/json-repair';
import { formatXml, jsonToXml, minifyXml, xmlToJson } from '@/lib/xml';
import { Tick } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const SAMPLE = '<?xml version="1.0" encoding="UTF-8"?><order id="0071"><!-- paid --><customer>Ana Silva</customer><items><item sku="A-1" qty="2">Coffee <b>beans</b></item><item sku="B-7" qty="1"/></items><note><![CDATA[Ring <twice>]]></note><total currency="EUR">19.90</total></order>';
const FILES = '.xml,.svg,.rss,.xhtml,.xsd,.xsl,.kml,.gpx,.txt';

export default function XmlTools() {
    const [numbers, setNumbers] = useState(false);
    const modes = useMemo<BenchMode[]>(() => [
        { id: 'format', label: 'Format', input: 'XML', output: 'Formatted XML', example: SAMPLE, fileName: 'formatted.xml', accept: FILES, placeholder: '<a><b>1</b></a>', run: (text) => formatXml(text) },
        { id: 'minify', label: 'Minify', input: 'XML', output: 'Minified XML', example: formatXml(SAMPLE), fileName: 'minified.xml', accept: FILES, placeholder: '<a>\n  <b>1</b>\n</a>', run: minifyXml },
        { id: 'json', label: 'XML to JSON', input: 'XML', output: 'JSON', example: SAMPLE, fileName: 'data.json', accept: FILES, reverse: 'xml', placeholder: '<a><b>1</b></a>', run: (text) => xmlToJson(text, numbers) },
        {
            id: 'xml', label: 'JSON to XML', input: 'JSON', output: 'XML', example: '{\n  "order": {\n    "@id": "0071",\n    "customer": "Ana Silva",\n    "item": ["Coffee", "Tea"]\n  }\n}', fileName: 'data.xml', accept: '.json,.txt', reverse: 'json', placeholder: '{"a": {"b": 1}}',
            run: (text) => jsonToXml(parseJson(text)),
        },
    ], [numbers]);

    return (
        <TextBench
            modes={modes}
            wrap={false}
            options={<Tick checked={numbers} onChange={setNumbers}>Turn numbers and true/false into JSON values</Tick>}
            guess={(text) => (/^\s*[[{]/.test(text) ? 'xml' : 'format')}
        />
    );
}
