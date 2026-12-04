import assert from "node:assert/strict";
import test from "node:test";
import { currencyForTimezone } from "../src/lib/currency-from-timezone.ts";

test("onboarding picks the currency from the browser timezone", () => {
  assert.equal(currencyForTimezone("Africa/Lagos"), "NGN");
  assert.equal(currencyForTimezone("Africa/Accra"), "GHS");
  assert.equal(currencyForTimezone("Africa/Nairobi"), "KES");
  assert.equal(currencyForTimezone("Africa/Johannesburg"), "ZAR");
  assert.equal(currencyForTimezone("Africa/Dakar"), "XOF");
  assert.equal(currencyForTimezone("Europe/London"), "GBP");
  assert.equal(currencyForTimezone("Europe/Berlin"), "EUR");
  assert.equal(currencyForTimezone("Europe/Dublin"), "EUR");
});

test("unknown or missing timezones fall back to US dollars", () => {
  assert.equal(currencyForTimezone("America/New_York"), "USD");
  assert.equal(currencyForTimezone("Asia/Tokyo"), "USD");
  assert.equal(currencyForTimezone("Europe/Zurich"), "USD");
  assert.equal(currencyForTimezone(undefined), "USD");
});
