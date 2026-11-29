from pathlib import Path
import json, re, zipfile, xml.etree.ElementTree as E
base=Path(__file__).resolve().parent.parent
casos=json.loads((base/'docs/casos-trazables.json').read_text(encoding='utf-8')); ids={c['id']:c for c in casos}
with zipfile.ZipFile(base/'docs/Informe_Biblioteca_UPAO_Casos_Detallados.docx') as z:
 root=E.fromstring(z.read('word/document.xml')); w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
 tables=root.findall('.//w:tbl',w); encontrados={}
 for t in tables:
  for r in t.findall('w:tr',w):
   cells=[''.join(c.itertext()) for c in r.findall('w:tc',w)]
   if not cells:continue
   m=re.match(r'(CP-\d{2}-\d{2}) — (.*)',cells[0]);
   if not m:continue
   k=m[1];assert k not in encontrados,k;assert k in ids,k;assert cells[0]==f"{k} — {ids[k]['titulo']} ({ids[k]['criterios']})",k
   assert len(cells)==3 and cells[1]==ids[k]['datos'] and cells[2]==ids[k]['esperado'],k
   encontrados[k]=True
 assert set(encontrados)==set(ids),'Word: CP ausentes o adicionales'
with zipfile.ZipFile(base/'docs/Casos_Prueba_20_Historias_Detallados.docx') as z:
 root=E.fromstring(z.read('word/document.xml')); w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
 tables=root.findall('.//w:tbl',w); encontrados={}
 for t in tables:
  for r in t.findall('w:tr',w):
   cells=[''.join(c.itertext()) for c in r.findall('w:tc',w)]
   if not cells:continue
   m=re.match(r'(CP-\d{2}-\d{2}) — (.*)',cells[0]);
   if not m:continue
   k=m[1];assert k not in encontrados,k;assert k in ids,k;assert cells[0]==f"{k} — {ids[k]['titulo']} ({ids[k]['criterios']})",k
   assert len(cells)==3 and cells[1]==ids[k]['datos'] and cells[2]==ids[k]['esperado'],k
   encontrados[k]=True
 assert set(encontrados)==set(ids),'Word: CP ausentes o adicionales'
with zipfile.ZipFile(base/'docs/Matriz_Biblioteca_UPAO_Casos_Detallados.xlsx') as z:
 ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}; wb=E.fromstring(z.read('xl/workbook.xml'))
 sh=next(s for s in wb.findall('s:sheets/s:sheet',ns) if s.attrib['name']=='Trazabilidad CP')
 rid=sh.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'];rel=E.fromstring(z.read('xl/_rels/workbook.xml.rels'));tar=next(x.attrib['Target'] for x in rel if x.attrib['Id']==rid);path=tar.lstrip('/') if tar.startswith('/') else 'xl/'+tar
 ss=[]
 if 'xl/sharedStrings.xml' in z.namelist():ss=[''.join(x.text or '' for x in si.findall('.//s:t',ns)) for si in E.fromstring(z.read('xl/sharedStrings.xml'))]
 def value(c):
  v=c.findtext('s:v',default='',namespaces=ns)
  return ss[int(v)] if c.attrib.get('t')=='s' else ''.join(x.text or '' for x in c.findall('.//s:t',ns)) if c.attrib.get('t')=='inlineStr' else v
 encontrados={}
 for r in E.fromstring(z.read(path)).findall('.//s:row',ns):
  cells={re.sub(r'\d','',c.attrib['r']):value(c) for c in r.findall('s:c',ns)}; k=cells.get('A','')
  if not re.fullmatch(r'CP-\d{2}-\d{2}',k):continue
  assert k in ids and k not in encontrados,k
  for col,key in [('B','hu'),('C','criterios'),('D','titulo'),('E','tipo'),('F','datos'),('G','esperado'),('H','archivo'),('L','riesgos')]:assert cells[col]==ids[k][key],f'{k}: Excel {col}'
  encontrados[k]=True
 assert set(encontrados)==set(ids),'Excel: CP ausentes o adicionales'
print(f'Word y Excel coinciden con catálogo de {len(ids)} CP (ID, título, criterios, datos, esperado y archivo/riesgo en Excel).')
