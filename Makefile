.PHONY: help test test-smoke test-full test-auth test-inventory test-sales test-accounting test-security test-perf test-uat lint typecheck security-scan clean docker-test docker-lint report coverage

PROJECT_DIR := $(dir $(realpath $(firstword $(MAKEFILE_LIST))))
BACKEND_DIR := $(PROJECT_DIR)backend
REPORTS_DIR := $(PROJECT_DIR)reports

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ── Local Test Commands ───────────────────────────────────────────────────────

test: ## Run full test suite with coverage
	cd $(BACKEND_DIR) && pytest -n auto --junitxml=$(REPORTS_DIR)/junit/full.xml --html=$(REPORTS_DIR)/full.html --self-contained-html --cov --cov-report=xml:$(REPORTS_DIR)/coverage.xml --cov-report=html:$(REPORTS_DIR)/coverage/html -v

test-smoke: ## Run smoke tests only
	cd $(BACKEND_DIR) && pytest -m smoke -n auto --junitxml=$(REPORTS_DIR)/junit/smoke.xml --html=$(REPORTS_DIR)/smoke.html --self-contained-html -v

test-auth: ## Run authentication tests
	cd $(BACKEND_DIR) && pytest -m "auth or security" -n auto --junitxml=$(REPORTS_DIR)/junit/auth.xml --html=$(REPORTS_DIR)/auth.html --self-contained-html -v

test-inventory: ## Run inventory tests
	cd $(BACKEND_DIR) && pytest -m inventory -n auto --junitxml=$(REPORTS_DIR)/junit/inventory.xml --html=$(REPORTS_DIR)/inventory.html --self-contained-html -v

test-sales: ## Run sales tests
	cd $(BACKEND_DIR) && pytest -m sales -n auto --junitxml=$(REPORTS_DIR)/junit/sales.xml --html=$(REPORTS_DIR)/sales.html --self-contained-html -v

test-accounting: ## Run accounting tests
	cd $(BACKEND_DIR) && pytest -m accounting -n auto --junitxml=$(REPORTS_DIR)/junit/accounting.xml --html=$(REPORTS_DIR)/accounting.html --self-contained-html -v

test-security: ## Run security tests
	cd $(BACKEND_DIR) && pytest -m security -v --junitxml=$(REPORTS_DIR)/junit/security.xml --html=$(REPORTS_DIR)/security.html --self-contained-html

test-perf: ## Run performance benchmarks
	cd $(BACKEND_DIR) && pytest -m performance --benchmark-json=$(REPORTS_DIR)/benchmark.json --benchmark-save=baseline -v

test-database: ## Run database integrity tests
	cd $(BACKEND_DIR) && pytest -m database -v --junitxml=$(REPORTS_DIR)/junit/database.xml --html=$(REPORTS_DIR)/database.html --self-contained-html

test-uat: ## Run UAT scenarios
	cd $(BACKEND_DIR) && pytest -m uat -v --junitxml=$(REPORTS_DIR)/junit/uat.xml --html=$(REPORTS_DIR)/uat.html --self-contained-html

test-regression: ## Run full regression suite
	cd $(BACKEND_DIR) && pytest -m regression -n auto --junitxml=$(REPORTS_DIR)/junit/regression.xml --html=$(REPORTS_DIR)/regression.html --self-contained-html --cov --cov-report=xml:$(REPORTS_DIR)/coverage/regression.xml -v

# ── Existing app tests ────────────────────────────────────────────────────────

test-app: ## Run existing app test suite
	cd $(BACKEND_DIR) && python manage.py test apps.rhinokhata.tests --verbosity=2

test-all: test test-app ## Run both pytest and Django test suites

# ── Lint & Type Check ─────────────────────────────────────────────────────────

lint: ## Run ruff linter
	cd $(BACKEND_DIR) && ruff check .

lint-fix: ## Run ruff linter with auto-fix
	cd $(BACKEND_DIR) && ruff check --fix .

typecheck: ## Run mypy type checker
	cd $(BACKEND_DIR) && mypy apps/ --ignore-missing-imports || true

# ── Security Scans ────────────────────────────────────────────────────────────

security-scan: ## Run bandit SAST and safety dependency check
	cd $(BACKEND_DIR) && bandit -r . -f html -o $(REPORTS_DIR)/security.html -ll || true
	cd $(BACKEND_DIR) && safety check -r requirements.txt --json > $(REPORTS_DIR)/safety.json || true

# ── Reports ───────────────────────────────────────────────────────────────────

report: ## Generate Allure report from results
	allure generate $(REPORTS_DIR)/allure-results -o $(REPORTS_DIR)/allure-report --clean || true

coverage: ## Open coverage report in browser
	open $(REPORTS_DIR)/coverage/html/index.html 2>/dev/null || xdg-open $(REPORTS_DIR)/coverage/html/index.html 2>/dev/null || true

# ── Docker ────────────────────────────────────────────────────────────────────

docker-test: ## Run tests in Docker
	docker compose -f docker-compose.test.yml up --build --abort-on-container-exit backend-tests

docker-test-smoke: ## Run smoke tests in Docker
	docker compose -f docker-compose.test.yml run --rm backend-tests pytest -m smoke -v

docker-lint: ## Run linter in Docker
	docker compose -f docker-compose.test.yml up --build lint

# ── Cleanup ───────────────────────────────────────────────────────────────────

clean: ## Remove generated report files
	rm -rf $(REPORTS_DIR)
	rm -rf $(BACKEND_DIR)tests/reports
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name '*.pyc' -delete 2>/dev/null || true
	find . -type f -name '.pytest_cache' -exec rm -rf {} + 2>/dev/null || true
