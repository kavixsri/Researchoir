
import os
import asyncio
from pathlib import Path
from fastapi.staticfiles import StaticFiles

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

load_dotenv(Path(__file__).with_name(".env"))

OPENALEX_API_URL = "https://api.openalex.org"
OPENALEX_API_KEY = os.getenv("OPENALEX_API_KEY")

REQUEST_TIMEOUT = 30.0
MAX_CONCURRENT_PUBLICATION_REQUESTS = 5


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="Researchoir API",
    description="Researcher discovery and academic research API",
    version="2.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip().rstrip("/")
        for origin in os.getenv(
            "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ],
    allow_methods=["GET"],
    allow_headers=["Accept", "Content-Type"],
)


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def get_institutions(author: dict) -> list[str]:
    """
    Extract institution names safely.

    OpenAlex returns last_known_institutions as a list,
    not as a single dictionary.
    """

    institutions = []

    last_known = author.get("last_known_institutions") or []

    if isinstance(last_known, dict):
        last_known = [last_known]

    if isinstance(last_known, list):
        for institution in last_known:
            if not isinstance(institution, dict):
                continue

            name = institution.get("display_name")

            if name and name not in institutions:
                institutions.append(name)

    # Fallback to affiliations
    affiliations = author.get("affiliations") or []

    if isinstance(affiliations, list):
        for affiliation in affiliations:
            if not isinstance(affiliation, dict):
                continue

            institution = affiliation.get("institution") or {}

            if isinstance(institution, dict):
                name = institution.get("display_name")

                if name and name not in institutions:
                    institutions.append(name)

    return institutions


def get_research_topics(author: dict) -> list[str]:
    """Extract research topic names from an OpenAlex author."""

    topics = []

    author_topics = author.get("topics") or []

    if not isinstance(author_topics, list):
        return topics

    for topic in author_topics:
        if not isinstance(topic, dict):
            continue

        name = topic.get("display_name")

        if name and name not in topics:
            topics.append(name)

    return topics[:10]


def get_author_id(author_id: str) -> str:
    """Convert a full OpenAlex author URL into its short ID."""

    if not author_id:
        return ""

    return author_id.rstrip("/").split("/")[-1]


def get_publication_title(work: dict) -> str:
    """Support OpenAlex display_name and older title responses."""

    return (
        work.get("display_name")
        or work.get("title")
        or "Untitled publication"
    )


def format_publication(work: dict) -> dict:
    """Convert an OpenAlex work into the frontend publication format."""

    authorships = work.get("authorships") or []

    authors = []

    if isinstance(authorships, list):
        for authorship in authorships:
            if not isinstance(authorship, dict):
                continue

            author = authorship.get("author") or {}

            if isinstance(author, dict):
                name = author.get("display_name")

                if name:
                    authors.append(name)

    primary_location = work.get("primary_location") or {}

    if not isinstance(primary_location, dict):
        primary_location = {}

    source = primary_location.get("source") or {}

    if not isinstance(source, dict):
        source = {}

    return {
        "title": get_publication_title(work),
        "publication_year": work.get("publication_year"),
        "publication_date": work.get("publication_date"),
        "doi": work.get("doi"),
        "authors": authors,
        "journal": source.get("display_name"),
        "url": work.get("doi") or work.get("id"),
    }


def format_researcher(author: dict) -> dict:
    """Convert an OpenAlex author into the frontend researcher format."""

    author_id = author.get("id", "")

    institutions = get_institutions(author)
    topics = get_research_topics(author)

    metrics = author.get("summary_stats") or {}

    if not isinstance(metrics, dict):
        metrics = {}

    primary_institution = (
        institutions[0] if institutions else "Institution not available"
    )

    return {
        "openalex_id": author_id,
        "full_name": author.get("display_name") or "Unknown researcher",

        "institutions": institutions,
        "primary_institution": primary_institution,

        "academic_position": "Not verified",

        "orcid": author.get("orcid"),

        "research_topics": topics,

        "research_metrics": {
            "works_count": author.get("works_count", 0) or 0,
            "cited_by_count": author.get("cited_by_count", 0) or 0,
            "h_index": metrics.get("h_index", 0) or 0,
            "i10_index": metrics.get("i10_index", 0) or 0,
            "two_year_mean_citedness": (
                metrics.get("2yr_mean_citedness", 0) or 0
            ),
        },

        "publications": [],

        "profile_source": "OpenAlex",
        "profile_url": author_id,
    }


# --------------------------------------------------
# OPENALEX REQUEST HELPER
# --------------------------------------------------

async def openalex_get(
    client: httpx.AsyncClient,
    endpoint: str,
    params: dict | None = None,
) -> dict:

    request_params = dict(params or {})

    if OPENALEX_API_KEY:
        request_params["api_key"] = OPENALEX_API_KEY

    response = await client.get(
        f"{OPENALEX_API_URL}/{endpoint.lstrip('/')}",
        params=request_params,
    )

    response.raise_for_status()

    return response.json()


# --------------------------------------------------
# RECENT PUBLICATIONS
# --------------------------------------------------

async def get_recent_publications(
    client: httpx.AsyncClient,
    author_id: str,
    semaphore: asyncio.Semaphore,
) -> list[dict]:

    short_id = get_author_id(author_id)

    if not short_id:
        return []

    params = {
        "filter": f"authorships.author.id:{short_id}",
        "sort": "publication_date:desc",
        "per_page": 3,
        "select": (
            "id,display_name,publication_year,publication_date,"
            "doi,authorships,primary_location"
        ),
    }

    try:
        async with semaphore:
            data = await openalex_get(
                client,
                "works",
                params,
            )

        results = data.get("results", [])

        if not isinstance(results, list):
            return []

        return [
            format_publication(work)
            for work in results
            if isinstance(work, dict)
        ]

    except (httpx.HTTPError, ValueError, KeyError):
        # Partial publication failures should not discard the author list.
        return []


# --------------------------------------------------
# ROUTES
# --------------------------------------------------

@app.get("/api")
async def root():
    return {
        "message": "Welcome to Researchoir API",
        "version": "2.1.0",
        "status": "running",
    }


@app.get("/api/health")
async def health_check():
    return {
        "status": "running",
        "service": "Researchoir API",
    }


# --------------------------------------------------
# RESEARCHER DISCOVERY
# --------------------------------------------------

@app.get("/api/researchers/search")
async def search_researchers(
    q: str = Query(
        ...,
        min_length=2,
        max_length=200,
        description="Research topic or researcher name",
    ),
    limit: int = Query(
        20,
        ge=1,
        le=30,
    ),
):

    q = q.strip()
    if len(q) < 2:
        raise HTTPException(status_code=422, detail="Enter at least two characters.")
    if not OPENALEX_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Researcher search needs an OpenAlex key on the server.",
        )

    authors_params = {
        "search": q,
        "per_page": limit,
        "select": (
            "id,orcid,display_name,works_count,cited_by_count,"
            "summary_stats,last_known_institutions,"
            "affiliations,topics"
        ),
    }

    try:
        async with httpx.AsyncClient(
            timeout=REQUEST_TIMEOUT,
            follow_redirects=False,
        ) as client:

            # 1. Search the dedicated OpenAlex Authors API
            author_data = await openalex_get(
                client,
                "authors",
                authors_params,
            )

            authors = author_data.get("results", [])

            if not isinstance(authors, list):
                raise HTTPException(
                    status_code=502,
                    detail="Unexpected researcher data received from OpenAlex.",
                )

            researchers = [
                format_researcher(author)
                for author in authors
                if isinstance(author, dict)
            ]

            # 2. Fetch recent publications concurrently
            semaphore = asyncio.Semaphore(
                MAX_CONCURRENT_PUBLICATION_REQUESTS
            )

            publication_tasks = [
                get_recent_publications(
                    client,
                    researcher["openalex_id"],
                    semaphore,
                )
                for researcher in researchers
            ]

            publication_results = await asyncio.gather(
                *publication_tasks
            )

            # 3. Attach publications to corresponding researchers
            for researcher, publications in zip(
                researchers,
                publication_results,
            ):
                researcher["publications"] = publications

            return {
                "query": q,
                "count": len(researchers),
                "results": researchers,
                "source": "OpenAlex",
            }

    except HTTPException:
        raise

    except httpx.HTTPStatusError as exc:
        # OpenAlex URLs contain the private API key. Keep upstream bodies
        # and exception strings out of responses and application logs.
        status = exc.response.status_code
        if status == 429:
            raise HTTPException(429, "OpenAlex rate limit reached. Try again later.") from None
        raise HTTPException(502, f"OpenAlex returned HTTP {status}.") from None
    except httpx.TimeoutException:
        raise HTTPException(504, "OpenAlex timed out. Please try again.") from None
    except (httpx.RequestError, ValueError, TypeError, AttributeError):
        raise HTTPException(502, "Could not read the OpenAlex response.") from None


# The UI uses hash routes. Register the static mount last so API routes win.
web_root = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if (web_root / "index.html").is_file():
    app.mount("/", StaticFiles(directory=web_root, html=True), name="web")
else:
    app.add_api_route("/", root, methods=["GET"], include_in_schema=False)
