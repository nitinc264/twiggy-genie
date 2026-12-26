import test from 'node:test';import assert from 'node:assert';import{unsafe,allergens}from'./guard.ts';
test('guardrails',()=>{const d={veg_type:'egg',jain_friendly:false,allergens:['peanut']};
 assert.equal(unsafe({diet:'nonveg',allergens:allergens(['Peanuts'])},d),'ALLERGEN');
 assert.equal(unsafe({diet:'veg',allergens:[]},d),'DIET');assert.equal(unsafe({diet:'eggetarian',allergens:[]},d),null)});
