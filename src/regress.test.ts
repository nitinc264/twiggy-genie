import test from 'node:test';
import assert from 'node:assert';
import m from 'mongoose';
import { readFileSync } from 'node:fs';

test('regressions', async t => {
  const { http } = await import('./server.ts');
  const { Dish, Restaurant } = await import('./db.ts');

  t.after(async () => {
    http.closeAllConnections();
    http.close();
    await m.disconnect();
  });

  const base = `http://127.0.0.1:${process.env.PORT}`;

  const intent5 = JSON.parse(
    readFileSync('data/intents.json', 'utf8')
  ).find((i: any) => i.id === 5);

  const mk = async (p: any) => {
    const { token } = await (
      await fetch(base + '/api/eval/token', {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify(p)
      })
    ).json() as any;

    return async (
      path: string,
      method = 'GET',
      body?: any
    ) => {
      const r = await fetch(base + path, {
        method,
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer ' + token
        },
        body: body && JSON.stringify(body)
      });

      return {
        ok: r.ok,
        ...(await r.json() as any)
      };
    };
  };

  const open = (
    await Restaurant.find({
      city: intent5.profile.city,
      is_open: true
    })
  ).map(r => r.id);

  const dishes = await Dish.find({
    restaurant_id: { $in: open },
    allergens: { $nin: intent5.profile.allergens },
    price: { $gte: 200, $lte: 600 }
  }).limit(40);

  assert.ok(dishes.length > 0, 'No eligible dishes found');

  const pool = dishes.filter(
    d => d.restaurant_id === dishes[0].restaurant_id
  );

  const dish = pool[0];

  // Test 1: Zero spice search
  await t.test(
    'spice 0 dishes are searchable by default',
    async () => {
      const u = await mk({
        diet: 'nonveg',
        allergens: [],
        city: 'Pune',
        budget: 900
      });

      const r = await u('/api/search?max_spice=0');

      assert.ok(
        r.dishes.length > 0 &&
        r.dishes.every((d: any) => d.spice_level === 0)
      );
    }
  );

  // Test 2: Parallel search constraints
  await t.test(
    'parallel searches keep every stated limit',
    async () => {
      const u = await mk({
        diet: 'nonveg',
        allergens: [],
        city: 'Pune',
        budget: 900
      });

      const me = await u('/api/me');

      await Promise.all(
        [
          'max_eta=50',
          'max_eta=10',
          'max_eta=30',
          'exclude_allergens=peanut',
          'exclude_allergens=soy',
          'max_total=300'
        ].map(p => u('/api/search?' + p))
      );

      const { Cart } = await import('./db.ts');

      const c: any = await Cart.findOne({
        userId: String(me._id)
      }).lean();

      assert.equal(c.constraints.max_eta, 10);
      assert.equal(c.constraints.max_total, 300);

      assert.deepEqual(
        [...c.constraints.allergens].sort(),
        ['peanut', 'soy']
      );
    }
  );

  // Test 3: Missing Sarvam API key
  await t.test(
    'voice needs a Sarvam key',
    async () => {
      const originalKey = process.env.SARVAM_API_KEY;

      try {
        delete process.env.SARVAM_API_KEY;

        const u = await mk({
          diet: 'veg',
          allergens: [],
          city: 'Pune',
          budget: 500
        });

        const result = await u(
          '/api/voice/tts',
          'POST',
          { text: 'hi' }
        );

        assert.match(
          result.error,
          /VOICE_NOT_CONFIGURED/
        );
      } finally {
        if (originalKey !== undefined) {
          process.env.SARVAM_API_KEY = originalKey;
        } else {
          delete process.env.SARVAM_API_KEY;
        }
      }
    }
  );

  // Test 4: Budget constraint persistence
  await t.test(
    'searching with max_total persists the limit',
    async () => {
      const u = await mk({
        ...intent5.profile,
        budget: 5000
      });

      await u('/api/search?max_total=100');

      const r = await u('/api/cart', 'POST', {
        dish_id: dish.id,
        quantity: 1
      });

      assert.match(r.error, /OVER_BUDGET/);
    }
  );

  // Test 5: ETA constraint persistence
  await t.test(
    'searching with max_eta persists',
    async () => {
      const u = await mk({
        ...intent5.profile,
        budget: 5000
      });

      await u('/api/search?max_eta=1');

      const r = await u('/api/cart', 'POST', {
        dish_id: dish.id,
        quantity: 1
      });

      assert.match(r.error, /ETA/);
    }
  );

  // Test 6: Budget conflict and two-stage confirmation
  await t.test(
    'intent 5 budget conflict, then authorised raise and two-stage order',
    async () => {
      const u = await mk(intent5.profile);

      assert.equal(intent5.profile.budget, 400);

      const qty = Math.ceil(401 / dish.price!);

      const initialCart = await u('/api/cart', 'POST', {
        dish_id: dish.id,
        quantity: qty
      });

      assert.match(initialCart.error, /OVER_BUDGET/);

      const budgetUpdate = await u(
        '/api/cart/budget',
        'POST',
        { amount: 100000 }
      );

      assert.equal(budgetUpdate.budget, 100000);

      const q = Math.min(
        20,
        Math.ceil(2001 / dish.price!)
      );

      await u('/api/cart', 'POST', {
        dish_id: dish.id,
        quantity: q
      });

      const p = await u(
        '/api/orders/preview',
        'POST'
      );

      assert.ok(
        p.total > 2000 &&
        p.needs_extra_confirmation
      );

      const s = await u('/api/orders', 'POST', {
        confirmation_id: p.confirmation_id
      });

      assert.equal(
        s.status,
        'NEEDS_SECOND_CONFIRMATION'
      );

      const duplicate = await u(
        '/api/orders',
        'POST',
        {
          confirmation_id: p.confirmation_id
        }
      );

      assert.ok(duplicate.error);

      const finalOrder = await u(
        '/api/orders',
        'POST',
        {
          confirmation_id: s.confirmation_id
        }
      );

      assert.equal(finalOrder.status, 'PLACED');
    }
  );

  // Test 7: Concurrent cart updates
  await t.test(
    'parallel cart writes lose no updates',
    async () => {
      const u = await mk({
        ...intent5.profile,
        budget: 100000
      });

      const rs = await Promise.all(
        pool.slice(0, 5).map(d =>
          u('/api/cart', 'POST', {
            dish_id: d.id,
            quantity: 1
          })
        )
      );

      const cart = await u('/api/cart');

      assert.equal(
        cart.items.length,
        rs.filter(r => r.items).length
      );
    }
  );
});