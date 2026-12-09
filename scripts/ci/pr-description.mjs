import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const owner = 'massif-01';

export function checkDescription({author,body}) {
  if(!author||author===owner) return 'Owner/local run: no mandatory review material.';
  for(const label of ['问题与原因','影响范围','验证结果','依据与限制']) {
    const match=body.match(new RegExp(`^## ${label}\\s*\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`,'m'));
    const content=match?.[1].replace(/<!--[\s\S]*?-->/g,'').trim();
    if(!content||/^待填写|^TODO$/i.test(content)) throw new Error(`PR description missing: ${label}`);
  }
  return 'Contributor description fields are present; Owner judges their substance.';
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const event=process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')) : {};
  const pr=event.pull_request;
  console.log(checkDescription({author:pr?.user?.login||null,body:pr?.body||''}));
}
