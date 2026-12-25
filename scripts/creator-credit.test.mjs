import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameCreator, gooseDevelopment } from '../app/lib/game-creator.ts';
const collaboration = (handle, slug) => ({ description: `Game description.\n\nA collaboration with Jake Clark (Goose Games). Original creator: @${handle}.`, playUrl: `https://www.spawn.co/@${handle}/${slug}` });
test('correctly credits both published collaborator games', () => {
  for (const [handle, slug] of [['longthunder','mech-wreck-shift'],['neverever','spin-theory']]) {
    assert.deepEqual(gameCreator(collaboration(handle,slug)),{label:`@${handle}`,href:`https://www.spawn.co/@${handle}`});
  }
});
test('keeps owned title byline unchanged', () => assert.deepEqual(gameCreator({description:'Owned game',playUrl:'https://orbitalsmash.com/'}),{label:'Goose Games',href:'https://jakedoesdev.com'}));
test('unknown or mismatched collaborator fails closed', () => {
  for (const playUrl of ['https://evil.example/@longthunder/mech-wreck-shift','https://www.spawn.co/@other/mech-wreck-shift','https://www.spawn.co/@longthunder/mech-wreck-shift/@other/mod','http://www.spawn.co/@longthunder/mech-wreck-shift','']) assert.deepEqual(gameCreator({...collaboration('longthunder','mech-wreck-shift'),playUrl}),{label:'Unverified creator'});
  assert.deepEqual(gameCreator({description:'A collaboration with Jake Clark (Goose Games).'}),{label:'Unverified creator'});
});

test('identifies the two confirmed co-developed games without changing original credit', () => {
  assert.equal(gooseDevelopment({id:'mech-wreck-shift',...collaboration('longthunder','mech-wreck-shift')}),true);
  assert.equal(gooseDevelopment({id:'spin-theory',...collaboration('neverever','spin-theory')}),true);
  assert.equal(gooseDevelopment({id:'spin-theory',...collaboration('other','spin-theory')}),false);
  assert.equal(gooseDevelopment({id:'another-collab',...collaboration('longthunder','another-collab')}),false);
  assert.equal(gooseDevelopment({id:'orbital-smash',description:'Owned game'}),false);
});
