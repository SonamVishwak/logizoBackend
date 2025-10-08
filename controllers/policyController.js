import Policy from "../models/Policy.js";

// Get policy by type
export const getPolicyByType = async (req, res) => {
  try {
    const policy = await Policy.findOne({ type: req.params.type });
    if (!policy) return res.status(404).json({ error: "Policy not found" });
    res.json(policy);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch policy" });
  }
};

// Create or update policy
export const saveOrUpdatePolicy = async (req, res) => {
  try {
    const { content } = req.body;
    let policy = await Policy.findOne({ type: req.params.type });

    if (policy) {
      policy.content = content;
      await policy.save();
    } else {
      policy = await Policy.create({ type: req.params.type, content });
    }

    res.json({ message: "Policy saved successfully", policy });
  } catch (error) {
    res.status(500).json({ error: "Failed to save policy" });
  }
};
