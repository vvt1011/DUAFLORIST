import test from 'node:test';
import assert from 'node:assert/strict';
import { invokeChat } from '../js/api.js';

function makeClient(invoke) {
  return { functions: { invoke } };
}

test('invokeChat gửi message tới Edge Function ai-chat và trả reply', async () => {
  let captured;
  const client = makeClient(async (name, options) => {
    captured = { name, options };
    return { data: { reply: 'Xin chào' }, error: null };
  });

  const reply = await invokeChat('hi', client);

  assert.equal(reply, 'Xin chào');
  assert.equal(captured.name, 'ai-chat');
  assert.deepEqual(captured.options, { body: { message: 'hi' } });
});

test('invokeChat ném lỗi có nội dung từ body JSON của Edge Function', async () => {
  const error = Object.assign(new Error('Edge Function returned a non-2xx status code'), {
    context: {
      json: async () => ({ error: 'Chưa cấu hình secret GEMINI_API_KEY trên Supabase.' }),
    },
  });
  const client = makeClient(async () => ({ data: null, error }));

  await assert.rejects(() => invokeChat('hi', client), /GEMINI_API_KEY/);
});

test('invokeChat ném lỗi theo error.message khi không đọc được body', async () => {
  const error = new Error('Failed to fetch');
  const client = makeClient(async () => ({ data: null, error }));

  await assert.rejects(() => invokeChat('hi', client), /Failed to fetch/);
});

test('invokeChat trả câu mặc định khi Edge Function không có reply', async () => {
  const client = makeClient(async () => ({ data: {}, error: null }));

  assert.match(await invokeChat('hi', client), /Xin lỗi/);
});
