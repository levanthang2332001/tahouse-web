import test from "node:test";
import assert from "node:assert/strict";
import { mapsSearchUrl, toStoreBranches } from "../../lib/store-branches.ts";

const main = { id: "addr-main", branchName: "Showroom Thủ Đức", address: "961A Kha Vạn Cân", isMain: true, images: ["/store/x.jpg"] };

test("branches: every address except the main one, in the admin's order, with their photos", () => {
  const q7 = { id: "q7", branchName: " Showroom Quận 7 ", address: "1 Nguyễn Văn Linh", mapUrl: "https://maps.app.goo.gl/q7", phone: " 0909 123.456 ", images: ["https://pub-a.r2.dev/store/q7.jpg", "/store/q7-2.jpg"] };
  const bd = { id: "bd", branchName: "Bình Dương", address: "2 Đại lộ Bình Dương" };
  assert.deepEqual(toStoreBranches([q7, main, bd], main), [
    { id: "q7", name: "Showroom Quận 7", address: "1 Nguyễn Văn Linh", mapUrl: "https://maps.app.goo.gl/q7", phone: "0909 123.456", phoneTel: "0909123456", images: ["https://pub-a.r2.dev/store/q7.jpg", "/store/q7-2.jpg"] },
    { id: "bd", name: "Bình Dương", address: "2 Đại lộ Bình Dương", mapUrl: mapsSearchUrl("2 Đại lộ Bình Dương"), phone: "", phoneTel: "", images: [] },
  ]);
});

test("branches: a branch without a directions link opens Google Maps on its address", () => {
  assert.equal(
    mapsSearchUrl("2 Đại lộ Bình Dương, Thủ Dầu Một"),
    "https://www.google.com/maps/search/?api=1&query=2%20%C4%90%E1%BA%A1i%20l%E1%BB%99%20B%C3%ACnh%20D%C6%B0%C6%A1ng%2C%20Th%E1%BB%A7%20D%E1%BA%A7u%20M%E1%BB%99t",
  );
});

test("branches: incomplete entries and unsafe image paths are left out", () => {
  const branches = toStoreBranches(
    [
      main,
      { branchName: "Chưa có địa chỉ", address: "  " },
      { branchName: "", address: "3 Lê Lợi" },
      { branchName: "Q1", address: "4 Lê Lợi", images: ["javascript:alert(1)", "//evil.example/a.jpg", " /store/q1.jpg ", 7, null] },
    ],
    main,
  );
  assert.deepEqual(branches.map((b) => [b.id, b.name, b.images]), [["branch-3", "Q1", ["/store/q1.jpg"]]]);
  assert.deepEqual(toStoreBranches([], undefined), []);
});
