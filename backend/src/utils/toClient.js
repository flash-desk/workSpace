// Mongoose toJSON transform: expose `id`, hide internals.
export const clientJSON = (extra) => ({
  versionKey: false,
  transform(doc, ret) {
    ret.id = ret.slug ?? String(ret._id);
    delete ret._id;
    delete ret.slug;
    delete ret.updatedAt;
    if (extra) extra(doc, ret);
    return ret;
  },
});
