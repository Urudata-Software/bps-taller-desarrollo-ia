const { Router } = require("express");
const { requireAuth } = require("../../shared/middlewares/auth");
const { searchQuerySchema } = require("./search.schemas");
const service = require("./search.service");

const router = Router();
router.use(requireAuth);

router.get("/search", async (req, res) => {
  const { q } = searchQuerySchema.parse(req.query);
  const term = q.trim();
  if (!term) {
    res.json({ projects: [], issues: [] });
    return;
  }
  const result = await service.search(term, req.user.id);
  res.json(result);
});

module.exports = { searchRouter: router };
