# Camunda 8 Wholesale Quote Automation

This academic project orchestrates a B2B wholesale quote from product lookup and credit review to customer response and fulfillment. It uses Camunda 8.8, two BPMN models, Camunda Forms, outbound HTTP connectors, and a dependency-free Node.js CLI.

## Process and routing

```mermaid
flowchart TD
    Request["Capture quote request"] --> Product["Look up product with DummyJSON"]
    Product -->|Found| Credit["Call solvency subprocess"]
    Product -->|404| Missing["End: product unavailable"]
    Credit -->|Not solvent| Rejected["End: rejected"]
    Credit -->|Solvent| Route{"Quote total"}
    Route -->|Up to 1,000| Draft["Generate draft with LLM"]
    Route -->|Above 1,000 through 10,000| Approval["Director review"]
    Route -->|Above 10,000| Rejected
    Approval -->|Approved| Draft
    Approval -->|Declined| Rejected
    Draft --> Review["Human review and send"]
    Review --> Reply{"Customer reply"}
    Reply -->|Counteroffer| Route
    Reply -->|Order| Fulfill["Calculate discount and prepare pallet"]
    Reply -->|Timeout| Expire["End: expired"]
    Fulfill --> Delivery["Record delivery"]
```

- [Main BPMN model](demande-devis.bpmn) defines intake, product lookup, amount rules, director approval and its reminder, quote review, customer response, parallel fulfillment and delivery.
- [Solvency subprocess](solvabilite.bpmn) supplies the financial review outcome to the main process.
- Camunda Forms handle quote intake, solvency, approval, quote review, pallet preparation and delivery.
- The amount thresholds shown above are evaluated by BPMN gateways using FEEL. This project implements decision rules directly in BPMN.
- The outbound REST connector drafts a French quote using `gpt-4o-mini`. Staff must review and validate the draft. A connector-reachable `OLLAMA_URL` optionally routes the request to an Ollama endpoint with `llama3.2:1b`.
- The order and counteroffer messages correlate on the quote number. A counteroffer updates quantity and returns the quote to amount-based routing. The response timer expires unanswered quotes.

## Run locally

1. Start a Camunda 8.8 development stack with the orchestration REST API, Tasklist, Operate and outbound Connectors runtime. Install Node.js 20 or newer. Use the [Camunda 8.8 Docker Compose quickstart](https://docs.camunda.io/docs/8.8/self-managed/quickstart/developer-quickstart/docker-compose/) or [Camunda 8 Run](https://docs.camunda.io/docs/8.8/self-managed/quickstart/developer-quickstart/c8run/).
2. Copy `.env.example` to `.env`. Set `CAMUNDA_URL` to the REST API origin, without `/v2`. Supply `CAMUNDA_TOKEN` when your local REST API requires bearer authentication. The CLI loads shell variables, or use the Node flag shown below to load the file.
3. Configure `OPENAI_API_KEY` separately as a secret in the Camunda Connectors runtime. With the Camunda Docker Compose quickstart, use its local `connector-secrets.txt`. The CLI's optional `test-ia` command uses the shell or `.env` key. The main process passes no OpenAI credential as a workflow variable.
4. Check the connection, deploy the forms and models, and start an instance.

```bash
node --env-file=.env projet.mjs etat
node --env-file=.env projet.mjs deployer
node --env-file=.env projet.mjs demarrer
```

5. Complete the forms in Tasklist and track instance state in Operate. Use the same quote number entered in the workflow to send a customer response. Publish a message after the process reaches its message subscription.

```bash
# Choose the order or counteroffer command for the scenario you are testing.
node --env-file=.env projet.mjs bon DEV-001
node --env-file=.env projet.mjs contre DEV-001 75
```

Use `node --env-file=.env projet.mjs produit 1` to inspect product pricing and estimate which quantities exercise each threshold. Run `node --env-file=.env projet.mjs rapport` to generate `rapport.html` and `evenements.csv` from Camunda history. Run `node simuler-rapport.mjs` for offline reporting with synthetic events.

## Project files

| Path | Purpose |
| --- | --- |
| [demande-devis.bpmn](demande-devis.bpmn) and [solvabilite.bpmn](solvabilite.bpmn) | Executable process definitions |
| [projet.mjs](projet.mjs) | Deploy resources, start a quote, publish customer messages and read process history |
| [rapport.mjs](rapport.mjs) and [simuler-rapport.mjs](simuler-rapport.mjs) | Process report rendering and offline demo |
| [.env.example](.env.example) | Local configuration template with blank credentials |
