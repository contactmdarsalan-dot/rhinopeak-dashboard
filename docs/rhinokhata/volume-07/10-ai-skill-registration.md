# Chapter 10: AI Skill Registration

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH10 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

Plugins can register AI skills — natural language capabilities that the AI Gateway exposes to users. When a user asks "Show low stock items", the AI Gateway finds the matching skill and executes it.

---

## 2. Declaring AI Skills

```json
{
  "ai": [
    {
      "skill": "Show low stock items",
      "description": "Lists products below minimum stock level",
      "permission": "inventory.stock.view",
      "confirmation_required": false
    },
    {
      "skill": "Find product {product_name}",
      "description": "Search for a product by name or SKU",
      "permission": "inventory.product.view",
      "parameters": [
        {
          "name": "product_name",
          "type": "text",
          "required": true,
          "description": "Product name or SKU to search"
        }
      ]
    },
    {
      "skill": "How much stock of {product_name} do we have?",
      "description": "Check current stock level for a specific product",
      "permission": "inventory.stock.view",
      "parameters": [
        {
          "name": "product_name",
          "type": "text",
          "required": true,
          "description": "Product name"
        }
      ]
    },
    {
      "skill": "Forecast demand for {product_name}",
      "description": "AI-based demand forecast for a product",
      "permission": "inventory.report.view",
      "parameters": [
        {
          "name": "product_name",
          "type": "text",
          "required": true,
          "description": "Product name"
        },
        {
          "name": "months",
          "type": "number",
          "required": false,
          "default": 3,
          "description": "Forecast horizon in months"
        }
      ]
    }
  ]
}
```

---

## 3. Implementing AI Skills

Skills are implemented as Python functions:

```python
# plugins/inventory/ai/skills.py
from rhinokhata.sdk import ai


@ai.skill("Show low stock items")
def show_low_stock(workspace_id, user, parameters):
    """List products below minimum stock level."""
    products = Product.find_low_stock(workspace_id)
    
    if not products:
        return {
            "response": "No products are currently low in stock.",
            "data": [],
        }
    
    response = f"Found {len(products)} products below minimum stock:\n\n"
    for p in products:
        response += f"- {p.name} (SKU: {p.sku}): {p.current_stock} units (min: {p.min_stock_level})\n"
    
    return {
        "response": response,
        "data": [{"name": p.name, "sku": p.sku, "stock": p.current_stock, "min": p.min_stock_level}
                 for p in products],
    }


@ai.skill("Find product {product_name}")
def find_product(workspace_id, user, parameters):
    """Search for a product by name or SKU."""
    query = parameters["product_name"]
    products = Product.search(workspace_id, query)
    
    if not products:
        return {"response": f"No products found matching '{query}'."}
    
    response = f"Found {len(products)} products:\n\n"
    for p in products:
        response += f"- {p.name} | SKU: {p.sku} | Stock: {p.current_stock} | Price: NPR {p.selling_price:,.2f}\n"
    
    return {"response": response, "data": [p.to_dict() for p in products]}


@ai.skill("Forecast demand for {product_name}")
def forecast_demand(workspace_id, user, parameters):
    """Predict future demand using historical data."""
    product_name = parameters["product_name"]
    months = int(parameters.get("months", 3))
    product = Product.find_by_name(workspace_id, product_name)
    
    if not product:
        return {"response": f"Product '{product_name}' not found."}
    
    # TODO: Implement ML-based forecast
    forecast = calculate_forecast(product.id, months)
    
    response = f"Demand forecast for {product.name} (next {months} months):\n"
    for month in forecast:
        response += f"- {month['month']}: {month['predicted_units']} units\n"
    
    return {"response": response, "data": forecast}
```

---

## 4. AI Gateway Integration

The AI Gateway handles:
1. **Intent matching** — Parse user query and match to registered skills
2. **Parameter extraction** — Extract parameters from natural language
3. **Permission checking** — Verify user has required permission
4. **Execution** — Call the skill function
5. **Response formatting** — Format response for the chat UI

### Skill Matching Flow

```
User: "how many steel rods do we have in stock?"

1. AI Gateway receives query
2. NLP matches to skill: "How much stock of {product_name} do we have?"
3. Extract parameter: product_name = "steel rod"
4. Check permission: inventory.stock.view → OK
5. Execute skill function
6. Format response in chat UI
```

### Skill Registration in SDK

```python
from rhinokhata.sdk import ai

class AISkillRegistry:
    def __init__(self):
        self.skills = {}
    
    def register(self, plugin_id, skill_def, handler_func):
        self.skills[skill_def["skill"]] = {
            "plugin_id": plugin_id,
            "definition": skill_def,
            "handler": handler_func,
        }
    
    def match_skill(self, query: str) -> dict | None:
        """Find the best matching skill for a natural language query."""
        best_match = None
        best_score = 0
        
        for skill_id, skill in self.skills.items():
            score = self._compute_similarity(query, skill_id)
            if score > best_score:
                best_score = score
                best_match = skill
        
        return best_match
    
    def _compute_similarity(self, query: str, skill_pattern: str) -> float:
        """Simple keyword matching. Production uses LLM-based matching."""
        # Replace {parameters} with wildcards
        pattern = re.sub(r"\{[^}]+\}", ".*", skill_pattern.lower())
        if re.fullmatch(pattern, query.lower()):
            return 1.0
        
        # Keyword overlap scoring
        query_words = set(query.lower().split())
        pattern_words = set(skill_pattern.lower().replace("{", "").replace("}", "").split())
        intersection = query_words & pattern_words
        return len(intersection) / max(len(pattern_words), 1)
```

---

## 5. AI Skill Categories

| Category | Example Skills | Permission Level |
|---|---|---|
| **Query** | "Show low stock items", "Find product X" | Read |
| **Analysis** | "Forecast demand for X", "Analyze stock turnover" | Read |
| **Action** | "Create purchase order for X", "Adjust stock of X to 50" | Write |
| **Report** | "Generate stock valuation report", "Show movement summary" | Read |

---

## 6. Best Practices

| Do | Don't |
|---|---|
| Use clear, natural language skill names | Use technical jargon or codes |
| Provide helpful parameter descriptions | Make all parameters required |
| Return both human-readable text + structured data | Return only raw JSON |
| Check permissions within the skill handler | Expose data without authorization |
| Handle "not found" cases gracefully | Crash on missing parameters |

---

*End of Chapter 10 — AI Skill Registration*
