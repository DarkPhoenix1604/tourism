// Minimal Express req/res/next mocks for unit tests (no dependencies).

export function mockReq(overrides = {}) {
  return { headers: {}, params: {}, body: {}, ...overrides };
}

export function mockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
  };
}

export function mockNext() {
  const next = () => {
    next.calls += 1;
  };
  next.calls = 0;
  return next;
}
