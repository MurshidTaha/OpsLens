import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLogs,investigate,evidenceQuery,rankRunbooks} from './investigate.mjs';
import {sample,runbooks} from './sample.mjs';
import {buildBM25} from './retrieval.mjs';
test('parses and sorts valid logs',()=>{
 const {events,errors}=parseLogs(sample.split('\n').reverse().join('\n'));
 assert.equal(errors.length,0);assert.equal(events.length,10);assert.equal(events[0].service,'gateway');
});
test('reports malformed input with line number',()=>{assert.match(parseLogs(sample+'\ninvalid').errors[0],/Line 11/);});
test('groups evidence and counts affected services',()=>{
 const report=investigate(parseLogs(sample).events);
 assert.equal(report.errors,5);assert.equal(report.warnings,2);assert.equal(report.firstError.service,'database');
 assert.equal(report.groups[0].events.length,2);
 assert.equal(report.services.reduce((sum,s)=>sum+s.errors,0),5);
});
test('recommends database runbook from observed evidence',()=>{
 const report=investigate(parseLogs(sample).events);
 assert.equal(rankRunbooks(runbooks,report.evidence,buildBM25(runbooks))[0].id,'db');
});

