/** Original two-page vector PDF fixture: blue square, then red square. */
export function tinyPdf():Uint8Array {
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> /Contents 4 0 R >>',
    '', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> /Contents 6 0 R >>',''
  ];
  for(const [index,color] of [[3,'0 0 1'],[5,'1 0 0']] as const){const stream=color+' rg\n20 20 100 100 re f\n';objects[index]='<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream';}
  let text='%PDF-1.7\n';const offsets=[0];
  objects.forEach((object,index)=>{offsets.push(text.length);text+=(index+1)+' 0 obj\n'+object+'\nendobj\n';});
  const xref=text.length;text+='xref\n0 7\n0000000000 65535 f \n';
  for(const offset of offsets.slice(1))text+=String(offset).padStart(10,'0')+' 00000 n \n';
  text+='trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return new TextEncoder().encode(text);
}
