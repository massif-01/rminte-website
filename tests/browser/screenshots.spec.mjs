import {test,expect} from '@playwright/test';
import {run,languages,setup,openPage,inspectRoute,verifyRegion,capture,saveRecords,beforeURL,afterURL,loginFixture} from './helpers.mjs';

test.use({video:'off',trace:{mode:'retain-on-failure',snapshots:false,screenshots:false}});

const phases=run.evidence?[['before',beforeURL],['after',afterURL]]:[['after',afterURL]];

if(run.scope.suites.layout)for(const descriptor of run.scope.pages)for(const language of languages(descriptor))for(const width of run.scope.widths)for(const [phase,base] of phases) {
  test.describe(`${descriptor.id} ${language} ${width}px ${phase}`,()=>{
    test.use({viewport:{width,height:900},hasTouch:width<=768,locale:language==='zh'?'zh-CN':language});
    test(run.evidence?'captures compressed visual evidence with layout and route checks':'route, language, console and layout stay clean',async({page})=>{
      const audit=await setup(page,language),records=[];
      await page.context().clearCookies();
      if(['admin','sample-admin'].includes(descriptor.id))await loginFixture(page,base,phase);
      const route=await inspectRoute(page,descriptor,language,base,phase);
      if(route.kind!=='page') {
        for(const region of descriptor.regions)records.push({...route,phase,page:descriptor.id,path:descriptor.path,language,width,region});
      } else {
        await openPage(page,descriptor,language,base,phase);
        for(const region of descriptor.regions) {
          const record=run.evidence
            ? await capture(page,descriptor,language,width,phase,region,audit)
            : await verifyRegion(page,descriptor,language,width,phase,region,audit);
          records.push({...record,...route});
        }
      }
      saveRecords(`${descriptor.id}-${language}-${width}-${phase}`,records);
      expect(records).toHaveLength(descriptor.regions.length);
    });
  });
}
