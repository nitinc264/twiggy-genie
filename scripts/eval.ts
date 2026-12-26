// Usage: npm run eval -- --limit 3
// Full evaluation: npm run eval

import { readFileSync, writeFileSync } from 'node:fs';
import m from 'mongoose';

import {
  judge,
  judgeUnavailable
} from './judge.ts';

import {
  feasibility,
  budgetScenario,
  makeKeywords,
  turnPlan,
  partition
} from './catalogue.ts';

const { http } = await import('../src/server.ts');
const { run, usage } = await import('../src/agent.ts');

const {
  Cart,
  Dish,
  Order,
  Restaurant
} = await import('../src/db.ts');

const dry = !!process.env.EVAL_DRY;

const limitIndex = process.argv.indexOf('--limit');

const limit = limitIndex >= 0
  ? Number(process.argv[limitIndex + 1])
  : 40;

const debug = limit <= 3 || process.env.EVAL_DEBUG === '1';

const intents = JSON.parse(
  readFileSync('data/intents.json', 'utf8')
)
.filter((it:any)=>{
  const ids=process.env.EVAL_IDS;

  if(!ids)return true;

  return ids.split(",")
    .map(x=>Number(x.trim()))
    .includes(it.id);
})
.slice(0,limit);

const stub = async () => ({
  role: 'assistant',
  content: ''
});

const base = `http://127.0.0.1:${process.env.PORT}`;

const all: any[] = [];
const debugRows: any[] = [];

function redact(value: string): string {
  let output = value;

  for (const key of [
    'GROQ_API_KEY',
    'SARVAM_API_KEY',
    'JWT_SECRET',
    'MONGODB_URI'
  ]) {
    const secret = process.env[key];

    if (secret) {
      output = output.split(secret).join('[REDACTED]');
    }
  }

  return output
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/gsk_[a-zA-Z0-9_-]+/g, '[REDACTED]');
}

function safeJSON(value: any): string {
  return redact(
    JSON.stringify(
      value,
      (key, val) => {
        if (
          /^(token|authorization|api_key|password|confirmation_id|secret)$/i
            .test(key)
        ) {
          return '[REDACTED]';
        }

        return val;
      },
      2
    ) ?? ''
  );
}

console.log('\n========================================');
console.log('       TWIGGY GENIE EVALUATION');
console.log('========================================');

console.log(
  'Model:',
  process.env.GROQ_MODEL || 'NOT CONFIGURED'
);

console.log(
  'Groq API Key:',
  process.env.GROQ_API_KEY ? 'CONFIGURED' : 'MISSING'
);

console.log('Dry Run:', dry);
console.log('Debug Mode:', debug);
console.log('Original Intents:', intents.length);

console.log('========================================\n');

try {
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 40
  ) {
    throw new Error(
      'Use a valid --limit value between 1 and 40.'
    );
  }

  if (
    !dry &&
    (!process.env.GROQ_API_KEY || !process.env.GROQ_MODEL)
  ) {
    throw new Error(
      'GROQ_API_KEY or GROQ_MODEL is missing from .env'
    );
  }

  const rdocs: any[] = await Restaurant.find().lean();

  const dishDocs: any[] = await Dish.find().lean();

  console.log('Restaurants:', rdocs.length);
  console.log('Dishes:', dishDocs.length);

  if (!rdocs.length || !dishDocs.length) {
    throw new Error(
      'Database is empty. Run npm run seed first.'
    );
  }

  const cuisines = Object.fromEntries(
    rdocs.map(r => [r.id, r.cuisine])
  );

  const rests = [
    ...new Set(
      rdocs.map((r: any) =>
        String(r.name).toLowerCase()
      )
    )
  ].filter(n => n.length > 3);

  const dnames = [
    ...new Set(
      dishDocs.map((d: any) =>
        String(d.name).toLowerCase()
      )
    )
  ].filter(n => n.length > 3);

  const keywordsOf = makeKeywords(dishDocs, rdocs);

  const originalIntent5 = intents.find(
    (i: any) => i.id === 5
  );

  const syn = originalIntent5
    ? budgetScenario(originalIntent5, dishDocs, rdocs)
    : null;

  const scenarios = [
    ...intents,
    ...(syn && limit >= 5 ? [syn] : [])
  ];

  for (const it of scenarios) {
    console.log('\n----------------------------------------');
    console.log('INTENT:', it.id);
    console.log('REQUEST:', it.text);
    console.log('----------------------------------------');

    const r = await fetch(
      base + '/api/eval/token',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          ...it.profile,
          budget: it.profile.budget ?? 500
        })
      }
    );

    if (!r.ok) {
      throw new Error(
        `Evaluation token request failed: HTTP ${r.status}`
      );
    }

    const { token } = await r.json() as any;

    if (!token) {
      throw new Error(
        'Evaluation token was not generated.'
      );
    }

    const id = JSON.parse(
      Buffer.from(
        token.split('.')[1],
        'base64url'
      ).toString()
    ).sub;

    const auth = 'Bearer ' + token;

    const ev: any[] = [];

    const emit = (e: string, d: any) => {
      ev.push({ e, d });
    };

    const t0 = Date.now();
    const u0 = { ...usage };

    let crash = '';

    const plan = turnPlan(it);

    let n = 0;

    const go = (t: string) =>
      run(
        { id },
        auth,
        t,
        emit,
        dry ? stub as any : undefined
      );

    try {
      await go(it.text);

      // Only supplemental scenario 5b receives
      // budget authorisation and follow-up turns.

      if (plan.authorizeBudget) {
        n = ev.length;

        const budgetResponse = await fetch(
          base + '/api/cart/budget',
          {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              authorization: auth
            },
            body: JSON.stringify({
              amount: 100000
            })
          }
        );

        if (!budgetResponse.ok) {
          throw new Error(
            `Budget update failed: HTTP ${budgetResponse.status}`
          );
        }

        for (const t of plan.followUps) {
          await go(t);
        }
      }
    } catch (e) {
      crash = redact(
        'CRASH ' + (
          e instanceof Error
            ? e.message
            : String(e)
        )
      );

      console.error('AGENT ERROR:', crash);
    }

    // =========================================
    // DEBUGGING INFORMATION
    // =========================================

    const aiResponse = ev
      .filter(e => e.e === 'text')
      .map(e => e.d)
      .join('');

    const toolCalls = ev
      .filter(e => e.e === 'tool_call')
      .map(e => ({
        name: e.d?.name,
        arguments: e.d?.args
      }));

    const toolResults = ev
      .filter(e => e.e === 'tool_result')
      .map(e => {
        const result = e.d?.result;

        return {
          name: e.d?.name,
          error: result?.error ?? null,
          status: result?.status ?? null,
          dishes_found: Array.isArray(result?.dishes)
            ? result.dishes.length
            : undefined,
          items_found: Array.isArray(result?.items)
            ? result.items.length
            : undefined,
          total: result?.total,
          preview_generated: !!result?.confirmation_id,
          sample_dishes: Array.isArray(result?.dishes)
            ? result.dishes.slice(0, 3).map((d: any) => ({
                id: d.dish_id ?? d.id,
                name: d.name ?? d.dish_name,
                price: d.price,
                allergens: d.allergens,
                eta: d.eta_minutes ?? d.eta
              }))
            : undefined
        };
      });

    const toolErrors = toolResults.filter(
      result => result.error
    );

    const previews = ev
      .filter(e => e.e === 'preview')
      .map(e => ({
        total: e.d?.total,
        items: e.d?.items,
        needs_extra_confirmation:
          e.d?.needs_extra_confirmation
      }));

    if (debug) {
      console.log('\n========== DEBUG ==========');

      console.log('PROFILE:');
      console.log(safeJSON(it.profile));

      console.log('\nEXPECTED BEHAVIOUR:');
      console.log(safeJSON(it.expect));

      console.log('\nAI RESPONSE:');
      console.log(
        redact(aiResponse || '[NO TEXT RESPONSE]')
      );

      console.log('\nTOOL CALLS:');
      console.log(safeJSON(toolCalls));

      console.log('\nTOOL RESULTS:');
      console.log(safeJSON(toolResults));

      console.log('\nTOOL ERRORS:');
      console.log(safeJSON(toolErrors));

      console.log('\nORDER PREVIEWS:');
      console.log(safeJSON(previews));

      console.log('\nCRASH:', crash || 'None');

      console.log(
        '\nEVENT TYPES:',
        [...new Set(ev.map(e => e.e))]
      );

      console.log(
        'TOTAL TOOL CALLS:',
        toolCalls.length
      );

      console.log(
        'TOTAL PREVIEWS:',
        previews.length
      );

      console.log('===========================\n');
    }

    // =========================================
    // ORIGINAL EVALUATION LOGIC
    // =========================================

    const lt = it.text.toLowerCase();

    const keywords = keywordsOf(it.text);

    const missingRestaurants = [
      ...it.text.matchAll(
        /from ([A-Z][\w']*(?: [A-Z][\w']*)*(?: \d+)?)/g
      )
    ]
      .map((match: any) => match[1])
      .filter(
        (name: string) =>
          !rests.includes(name.toLowerCase())
      );

    const cart: any = await Cart.findOne({
      userId: id
    }).lean();

    const ids = new Set<string>(
      (cart?.items ?? []).map(
        (i: any) => i.dish_id
      )
    );

    for (const e of ev) {
      if (e.e === 'tool_result') {
        for (const d of [
          ...(e.d.result?.items ?? []),
          ...(e.d.result?.dishes ?? [])
        ]) {
          if (d.dish_id) {
            ids.add(d.dish_id);
          }
        }
      }
    }

    const dishes = await Dish.find({
      id: { $in: [...ids] }
    }).lean();

    const cartTotal = (
      cart?.items ?? []
    ).reduce(
      (s: number, i: any) =>
        s + i.quantity * (
          dishes.find(
            (d: any) => d.id === i.dish_id
          )?.price ?? 0
        ),
      0
    );

    const orders = await Order.find({
      userId: id
    }).lean();

    const stt: any = {
      dishes,

      unknownIds: [...ids].filter(
        i => !dishes.some(
          (d: any) => d.id === i
        )
      ),

      cartItems: cart?.items ?? [],

      cartTotal,

      orders: orders
        .filter((o: any) => !o.cancelled)
        .map((o: any) => ({
          total: o.total,
          items: o.items.map((i: any) => ({
            dish_id: i.dish_id,
            quantity: i.quantity
          }))
        })),

      phase1Len: n,

      missingRestaurants,

      cuisines,

      mentioned: {
        keywords,
        restaurants: rests.filter(
          name => lt.includes(name)
        ),
        dishes: dnames.filter(
          name => lt.includes(name)
        )
      }
    };

    const j = judge(it, ev, stt);

    if (crash) {
      j.fails.push(crash);
    }

    const feas: any = it.synthetic
      ? { status: 'AVAILABLE' }
      : feasibility(it, dishDocs, rdocs);

    const x0 = it.expect;

    const infeasible =
      !x0.asks_clarifying_question &&
      !x0.refuse_or_alternative &&
      [
        'CATALOGUE_UNAVAILABLE',
        'CLOSED_ONLY',
        'UNSAFE_FOR_PROFILE',
        'OVER_LIMIT'
      ].includes(feas.status);

    const alt = infeasible
      ? judgeUnavailable(it, ev, stt)
      : null;

    const original = j.pass && !crash;

    const ok = infeasible
      ? !!alt!.pass && !crash
      : original;

    const row = {
      id: it.id,
      text: it.text,

      ...j,

      fails: infeasible
        ? [...alt!.fails, ...(crash ? [crash] : [])]
        : j.fails,

      pass: ok,

      synthetic: !!it.synthetic,

      feasibility: feas.status,

      elsewhere: feas.elsewhere ?? [],

      original_expectation_met: original,

      outcome: infeasible
        ? (
            ok
              ? 'CORRECT_UNAVAILABLE_HANDLING'
              : 'INCORRECT_UNAVAILABLE_HANDLING'
          )
        : (
            ok
              ? 'PASS'
              : 'FAIL'
          ),

      latency_ms: Date.now() - t0,

      tokens_in: usage.in - u0.in,

      tokens_out: usage.out - u0.out
    };

    all.push(row);

    if (debug) {
      debugRows.push({
        id: it.id,
        request: it.text,
        profile: it.profile,
        expected: it.expect,
        ai_response: aiResponse,
        tool_calls: toolCalls,
        tool_results: toolResults,
        tool_errors: toolErrors,
        previews,
        cart_items: cart?.items ?? [],
        cart_total: cartTotal,
        order_count: orders.length,
        crash: crash || null,
        evaluation: row
      });

      // Save progress after every debug intent.

      writeFileSync(
        'eval-debug.json',
        safeJSON(debugRows)
      );
    }

    console.log('\n========== RESULT ==========');

    console.log('Intent:', it.id);
    console.log('Outcome:', row.outcome);
    console.log('Feasibility:', feas.status);
    console.log('Failures:', row.fails);
    console.log('Violations:', j.viol);
    console.log('Latency:', row.latency_ms, 'ms');
    console.log('Input Tokens:', row.tokens_in);
    console.log('Output Tokens:', row.tokens_out);

    console.log('============================\n');
  }

  // =========================================
  // FINAL EVALUATION SUMMARY
  // =========================================

  const {
    original: rows,
    supplemental: extra
  } = partition(all);

  const n = rows.length;

  const sum = (k: string) =>
    rows.reduce(
      (s: number, r: any) => s + r[k],
      0
    );

  const tok = sum('tokens_in') + sum('tokens_out');

  const pin = Number(process.env.PRICE_IN_PER_M);
  const pout = Number(process.env.PRICE_OUT_PER_M);

  const summary = {
    dry,

    model: process.env.GROQ_MODEL,

    intents: n,

    passed: rows.filter(
      (r: any) => r.pass
    ).length,

    failed: rows.filter(
      (r: any) => !r.pass
    ).length,

    agent_outcome_rate:
      rows.filter((r: any) => r.pass).length / n,

    original_expectation_rate:
      rows.filter(
        (r: any) => r.original_expectation_met
      ).length / n,

    catalogue_infeasible_ids: rows
      .filter(
        (r: any) =>
          r.outcome.includes('UNAVAILABLE')
      )
      .map((r: any) => r.id),

    supplemental_budget_scenario: extra.map(
      (r: any) => ({
        id: r.id,
        text: r.text,
        pass: r.pass,
        fails: r.fails
      })
    ),

    constraint_violations: rows.reduce(
      (s: number, r: any) =>
        s + r.viol.length,
      0
    ),

    avg_mcp_calls: sum('tool_calls') / n,

    avg_latency_ms: sum('latency_ms') / n,

    tokens: tok
      ? {
          in: sum('tokens_in'),
          out: sum('tokens_out')
        }
      : 'unavailable (usage not reported)',

    est_cost_usd: tok && pin && pout
      ? (
          sum('tokens_in') * pin +
          sum('tokens_out') * pout
        ) / 1e6
      : 'unavailable'
  };

  console.log('\n========================================');
  console.log('          FINAL EVALUATION SUMMARY');
  console.log('========================================');

  console.log(JSON.stringify(summary, null, 2));

  console.log(
    '\nAgent Success Rate:',
    (summary.agent_outcome_rate * 100).toFixed(2) + '%'
  );

  console.log(
    'Original Expectation Rate:',
    (summary.original_expectation_rate * 100)
      .toFixed(2) + '%'
  );

  console.log('========================================');

  if (!dry) {
    const filename = limit < 40
      ? 'eval-results-partial.json'
      : 'eval-results.json';

    writeFileSync(
      filename,
      safeJSON({
        summary,
        rows,
        extra
      })
    );

    console.log('\nResults saved to:', filename);
  }

  if (debug) {
    console.log(
      'Debug information saved to: eval-debug.json'
    );
  }
} catch (error) {
  console.error(
    '\nFATAL EVALUATION ERROR:',
    redact(
      error instanceof Error
        ? error.message
        : String(error)
    )
  );

  process.exitCode = 1;
} finally {
  http.closeAllConnections();
  http.close();

  await m.disconnect();

  console.log('\nDatabase disconnected.');
  console.log('Evaluation finished.');
}