# RAG Chatbot on AWS — Architecture Flow

**Architecture Pattern:** Retrieval-Augmented Generation (RAG) Chatbot using Amazon Bedrock Knowledge Bases

---

## Overview

A contextual chatbot that answers user questions by retrieving relevant information from your own data sources and generating grounded, cited responses using generative AI. Built entirely on AWS managed services — no infrastructure to manage.

This architecture is ideal for:
- Customer support bots grounded in your documentation
- Internal knowledge assistants for employees
- Public-facing Q&A systems backed by your website or documents

---

## Architecture Components

| Component | AWS Service | Purpose |
|---|---|---|
| Chatbot UI | Web Application | Chat interface (React, Angular, or embedded widget) |
| API Layer | Amazon API Gateway | REST API endpoint that receives user queries |
| Query Handler | AWS Lambda | Processes queries and calls Bedrock APIs |
| Knowledge Base | Amazon Bedrock Knowledge Base | Manages RAG — crawling, chunking, retrieval, augmentation, and generation |
| Foundation Model | Amazon Bedrock (LLM) | Generates natural language responses from augmented prompts |
| Embedding Model | Amazon Bedrock (Embeddings) | Converts text into vector embeddings for semantic search |
| Vector Store | Amazon OpenSearch Serverless | Stores and searches document embeddings |
| Data Source | Website URLs / S3 Documents | Your content — web pages, PDFs, docs, FAQs |

---

## Flow A — Data Ingestion (Automated)

Bedrock Knowledge Base handles this entire pipeline automatically on a configured schedule.

```
Your Data Sources (Website URLs / S3 Documents)
        │
        ▼
  ┌─────────────┐
  │  Step A1     │  Bedrock crawls your website URLs or
  │  Crawl/Fetch │  reads documents from S3
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step A2     │  Content is split into smaller chunks
  │  Chunking    │  for efficient retrieval
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step A3     │  Each chunk is converted into a vector
  │  Embedding   │  embedding capturing its semantic meaning
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step A4     │  Vectors are indexed in OpenSearch
  │  Indexing    │  Serverless with source document mapping
  └─────────────┘
```

### Step Details

**A1 — Crawl / Fetch**
- For web data sources: Bedrock's built-in web crawler fetches and extracts content from configured URLs
- For S3 data sources: Bedrock reads documents (PDF, TXT, HTML, MD, CSV, DOC) from your S3 bucket
- Sync runs on a schedule (daily, weekly) or on-demand

**A2 — Chunking**
- Documents are split into smaller, overlapping chunks
- Configurable chunk size (recommended: 200–300 tokens with 10–20% overlap)
- Balances retrieval precision with context completeness

**A3 — Embedding**
- Each chunk is converted into a high-dimensional vector using an embedding model (e.g., Amazon Titan Embeddings)
- Vectors capture semantic meaning — similar content produces similar vectors

**A4 — Indexing**
- Vectors are stored in Amazon OpenSearch Serverless
- Each vector maintains a mapping back to its source document for citations

---

## Flow B — User Query (Real-Time)

Executes every time a user asks a question.

```
User
  │
  ▼
  ┌─────────────┐
  │  Step B1     │  User types a question in the
  │  Send Query  │  chatbot interface
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B2     │  Query is sent to Amazon API Gateway
  │  API Gateway │  REST endpoint via HTTPS
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B3     │  API Gateway invokes the Query Handler
  │  Lambda      │  Lambda function
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B4     │  Lambda calls Bedrock Knowledge Base
  │  Retrieve &  │  RetrieveAndGenerate API
  │  Generate    │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B5     │  User query is converted into a
  │  Query       │  vector embedding
  │  Embedding   │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B6     │  Semantic similarity search finds
  │  Vector      │  the most relevant document chunks
  │  Search      │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B7     │  Retrieved chunks + user query are
  │  Augment     │  combined into an augmented prompt
  │  Prompt      │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B8     │  Foundation model generates a natural
  │  Generate    │  language response grounded in the
  │  Response    │  retrieved context
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │  Step B9     │  Response with source citations is
  │  Return      │  returned to the user through
  │  Answer      │  Lambda → API Gateway → Chatbot UI
  └─────────────┘
```

### Step Details

**B1 — Send Query**
- User types a natural language question
- Example: "What is your return policy?" or "How do I configure VPN access?"

**B2 — API Gateway**
- HTTPS POST request with the query and session ID
- Session ID enables multi-turn conversation continuity

**B3 — Lambda**
- Validates the request
- Calls Bedrock `RetrieveAndGenerate` API

**B4 — RetrieveAndGenerate**
- Single API call that handles retrieval + generation
- Returns a session ID for conversation continuity

**B5 — Query Embedding**
- The user's question is converted into a vector using the same embedding model used during ingestion

**B6 — Vector Search**
- The query vector is compared against all indexed vectors in OpenSearch Serverless
- Returns the top-K most semantically similar chunks

**B7 — Augment Prompt**
- A prompt is constructed combining:
  - The original user question
  - The retrieved document chunks as context
  - Instructions to answer based on context and cite sources

**B8 — Generate Response**
- The foundation model generates a grounded answer
- The response is based on your actual data, not the model's training data

**B9 — Return Answer**
- The answer + source citations flow back: Bedrock → Lambda → API Gateway → Chatbot UI
- Users see the answer with clickable source links

---

## Conversation Continuity

The architecture supports multi-turn conversations using Bedrock's built-in session management:

1. **First query** — `RetrieveAndGenerate` returns a `sessionId`
2. **Follow-up queries** — Pass the same `sessionId` to maintain context
3. **Example:**
   - User: "What is the pricing for the Pro plan?"
   - Bot: "The Pro plan costs $49/month and includes..."
   - User: "What about the Enterprise plan?"
   - Bot: (understands this refers to pricing)

---

## Key Design Decisions

| Decision | Rationale |
|---|---|
| **Amazon Bedrock Knowledge Base** | Fully managed RAG — no custom chunking, embedding, or retrieval logic needed |
| **Web Crawler data source** | Crawls your website directly — no manual content export required |
| **OpenSearch Serverless** | Serverless vector store — auto-scales, no infrastructure to manage |
| **API Gateway + Lambda** | Serverless compute — pay per request, scales to zero |
| **Citation support** | Every answer includes source URLs for user verification |
| **Session-based memory** | Multi-turn conversations without custom state management |

---

## AWS Services Used

```
┌──────────────────────────────────────────────────┐
│                  Amazon Bedrock                   │
│  ┌──────────────┐  ┌───────────┐  ┌───────────┐  │
│  │ Knowledge    │  │ Foundation│  │ Embedding │  │
│  │ Base (RAG)   │  │ Model     │  │ Model     │  │
│  └──────────────┘  └───────────┘  └───────────┘  │
└──────────────────────────────────────────────────┘
         │                                │
         ▼                                ▼
┌─────────────────┐            ┌──────────────────┐
│ Amazon OpenSearch│            │ Amazon API       │
│ Serverless      │            │ Gateway          │
│ (Vector Store)  │            │ (REST API)       │
└─────────────────┘            └────────┬─────────┘
                                        │
                                        ▼
                               ┌──────────────────┐
                               │ AWS Lambda        │
                               │ (Query Handler)   │
                               └──────────────────┘
```

---

## Cost Optimization Tips

- **Serverless everything** — pay only for what you use (no idle costs)
- **Cache frequent queries** — use API Gateway caching to avoid repeated Bedrock calls
- **Right-size the model** — start with a smaller model (Nova Micro/Lite) and upgrade only if quality is insufficient
- **Crawl schedule** — sync weekly unless your content changes daily
- **Throttle API** — set rate limits to prevent unexpected costs from abuse
