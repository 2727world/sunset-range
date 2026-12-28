// Use public controls, waiting for each server-confirmed planting spot.
export async function workPatch(page,cmd){
 await page.locator('[data-c="'+cmd+'"]:visible').last().click();
 await page.locator('#patchCount').waitFor();
 for(let n=1;n<=6;n++){
  await page.keyboard.press('Space');
  if(n===6)await page.locator('#patchCount').waitFor({state:'detached'});
  else await page.locator('#patchCount').filter({hasText:n+'/6'}).waitFor();
 }
}
