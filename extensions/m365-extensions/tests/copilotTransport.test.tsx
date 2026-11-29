import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CopilotSdkSession, serviceDiagnostic} from '../src/modules/copilot/CopilotSdkSession';

test('service diagnostics preserve useful codes and redact credentials', async () => {
  const response = new Response(JSON.stringify({error: {code: 'InsufficientDelegatedPermissions', message: 'Denied Bearer secret-value'}}), {status:403});
  const diagnostic = await serviceDiagnostic(response);
  assert.match(diagnostic, /HTTP 403; InsufficientDelegatedPermissions/);
  assert.ok(!diagnostic.includes('secret-value'));
  assert.equal(await serviceDiagnostic(new Response('private HTML', {status:401})), ' (HTTP 401)');
});

test('default transport calls browser fetch without a session receiver', async () => {
  const original = globalThis.fetch;
  let called = false;
  globalThis.fetch = async function(this: unknown) {
    assert.ok(this === undefined || this === globalThis);
    called = true;
    return new Response('', {status: 403});
  } as typeof fetch;
  try {
    const session = new CopilotSdkSession(async () => 'token');
    await assert.rejects(session.send('hello', () => undefined, new AbortController().signal), /not authorized/);
    assert.equal(called, true);
  } finally {globalThis.fetch = original;}
});

test('authenticated chat keeps conversation isolated and resets without replay', async () => {
  const calls: {url: string; init: RequestInit}[] = [];
  const mock = (async (input: string | URL | Request, init: RequestInit) => {
    calls.push({url: String(input), init});
    const first = calls.length === 1 || calls.length === 4;
    const text = first ? 'event: end\r\ndata: {}\r\n\r\n' : 'event: activity\r\ndata: {"type":"message","id":"a","text":"Policy source","conversation":{"id":"c1"}}\r\n\r\nevent: end\r\ndata: {}\r\n\r\n';
    const bytes = new TextEncoder().encode(text);
    return new Response(new ReadableStream({start(controller) {
      for (let i=0;i<bytes.length;i+=7) controller.enqueue(bytes.slice(i,i+7));
      controller.close();
    }}), {headers: {'content-type':'text/event-stream', 'x-ms-conversationid':'c1'}});
  }) as typeof fetch;
  const session = new CopilotSdkSession(async ()=>'work-token', mock);
  const answers: string[] = [];
  await session.send('policy', reply=>answers.push(reply.text), new AbortController().signal);
  await session.send('next', reply=>answers.push(reply.text), new AbortController().signal);
  assert.deepEqual(answers,['Policy source','Policy source']);
  assert.equal(calls.length,3);
  assert.match(calls[1].url,/conversations\/c1\?/);
  assert.equal((calls[1].init.headers as Record<string,string>).Authorization,'Bearer work-token');
  assert.equal(JSON.parse(String(calls[1].init.body)).activity.text,'policy');
  session.reset();
  await session.send('new', ()=>undefined, new AbortController().signal);
  assert.equal(calls.length,5);
  assert.equal(JSON.parse(String(calls[3].init.body)).emitStartConversationEvent,false);
});

test('denied agent does not retry or leak the response body', async () => {
  let calls=0;
  const session = new CopilotSdkSession(async ()=>'token', (async ()=>{
    calls++; return new Response('private diagnostic',{status:403});
  }) as typeof fetch);
  await assert.rejects(session.send('question',()=>assert.fail('No answer expected'),new AbortController().signal), /not authorized/);
  assert.equal(calls,1);
});
