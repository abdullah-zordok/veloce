import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {project} from '../server/domain.ts'
import {tables} from '../server/config.ts'

test('fixture projects every table, genuine USD prices and zero-cost design options',()=>{
 const input=fixture(),before=structuredClone(input)
 const a=project(input,null)
 assert.deepEqual(input,before)
 for(const name of tables)assert.ok(a.tables[name].length,name)
 assert.deepEqual(a.state.quotes.map(q=>q.usd),[107000,85450])
 for(const q of a.state.quotes){
 assert.match(q.reference,/^VL-[A-F0-9]{16}$/)
 assert.equal(a.tables.configuration_items.filter(x=>x.build===q.build).reduce((n,x)=>n+x.usd,0),q.usd)
 }
 assert.deepEqual(project(input,a.state),a)
 assert.deepEqual(project(JSON.parse(JSON.stringify(a.state)),null),a)
 input.comparison.reverse()
 input.garage[0].shot.angle=0
 assert.deepEqual(project(input,a.state).state.quotes,a.state.quotes)
 input.active='1.gt.rosso.aero.ink'
 const b=project(input,a.state)
 assert.equal(b.state.quotes[0].usd,82000)
 assert.notEqual(b.state.quotes[0].reference,a.state.quotes[0].reference)
})
test('invalid options, overposting, files, user labels and invalid routes rejected',()=>{
 for(const patch of [
 {active:'1.rs.ocean.blade.fire'}, {comparison:['2.x.ember.ridge.pine.trail']},
 {active:'1.gt.rosso.aero.ink.sport'}, {active:'2.xr.ember.ridge.pine.sky'},
 {active:'1.gt.rosso.aero.ink.art-9-1'}, {garage:[{...fixture().garage[0],name:'private'}]},
 {garage:[{...fixture().garage[0],shot:{scene:0,light:1,angle:8}}]},
 {price:1},{file:'raw'}, {garage:Array(201).fill(fixture().garage[0])},
 {trip:{...fixture().trip,pair:[1,1]}},{trip:{...fixture().trip,pair:[1,2]}},
 {trip:{...fixture().trip,settings:{...fixture().trip.settings,closed:[123]}}}
 ])assert.throws(()=>project({...fixture(),...patch},null))
 const {state}=project(fixture(),null)
 state.quotes[0].usd=1
 assert.throws(()=>project(state,null))
 assert.throws(()=>project('x'.repeat(524289),null))
})
test('trip depends on wheels, station closures and final charge without altering saved plan',()=>{
 const a=fixture(),s=a.trip.settings
 const run=()=>project(a,null).tables.trip_plans[0].vehicles
 const [rs,xr]=run()
 assert.equal(rs.standard.range,510*.95)
 assert.equal(xr.standard.range,545*.95)
 assert.ok(rs.preview.minutes<rs.standard.minutes)
 assert.ok(rs.preview.remaining>=s.reserve)
 s.closed=[100,200,300]
 assert.equal(run()[0].standard.minutes,null)
 assert.equal(run()[0].preview.minutes,null)
 a.garage=[];a.trip.pair=['demo1','demo2'];s.closed=[]
 assert.equal(run()[1].standard.range,620)
 a.trip=null;a.comparison=[]
 assert.deepEqual(project(a,null).tables.trip_plans,[])
})
