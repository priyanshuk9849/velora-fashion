'use strict';
const assert=require('node:assert/strict');
const {VELORA_DESIGNS,VELORA_COLORS,VELORA_EXPANSION}=require('./catalog.js');
assert.equal(VELORA_DESIGNS.length,36);
assert.equal(VELORA_COLORS.length,9);
assert.equal(VELORA_EXPANSION.length,324);
assert.equal(new Set(VELORA_EXPANSION.map(p=>p.id)).size,324);
for (const base of VELORA_DESIGNS){
 const colors=VELORA_EXPANSION.filter(p=>p.baseId===base.baseId);
 assert.equal(colors.length,9);
 assert.equal(new Set(colors.map(x=>x.color)).size,9);
}
for (const cat of ['Women','Men','Accessories']) assert.equal(VELORA_EXPANSION.filter(x=>x.category===cat).length,108);
for (const p of VELORA_EXPANSION){
 assert(p.price>0 && p.sizes.length>0);
 assert(p.atlas>=0&&p.atlas<3&&p.col>=0&&p.col<4&&p.row>=0&&p.row<3);
 assert(/^#[\da-f]{6}$/i.test(p.hex));
}
console.log('Catalog checks passed: 324 uniquely identified colorways, 36 families, 9 colors, 108 per department.');
const {VELORA_CAMPAIGN}=require('./catalog.js');
assert.equal(VELORA_CAMPAIGN.length,24);
assert.equal(new Set([...VELORA_EXPANSION,...VELORA_CAMPAIGN].map(x=>x.id)).size,348);
for(const p of VELORA_CAMPAIGN){assert(p.tryon&&p.nativeColor);assert(p.atlas===3||p.atlas===4);assert(p.editorialAtlas===p.atlas-3)}
console.log('Color in Motion: 24 unique designed looks, all with their own styling cutout.');
