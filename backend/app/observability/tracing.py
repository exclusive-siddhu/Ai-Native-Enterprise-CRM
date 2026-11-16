import os
from app.core.config import settings
from app.core.logging import logger

_tracer_initialized = False


def setup_observability():
    """Configure Arize Phoenix OpenInference tracer exporter."""
    global _tracer_initialized
    if _tracer_initialized or not settings.ENABLE_TRACING or settings.ENVIRONMENT == "test":
        return

    try:
        from openinference.instrumentation.google_genai import GoogleGenAIInstrumentor
        from opentelemetry import trace
        from opentelemetry.sdk.trace import TracerProvider
        from opentelemetry.sdk.trace.export import BatchSpanProcessor
        from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter

        endpoint = settings.PHOENIX_COLLECTOR_ENDPOINT
        exporter = OTLPSpanExporter(endpoint=endpoint)
        provider = TracerProvider()
        provider.add_span_processor(BatchSpanProcessor(exporter))
        trace.set_tracer_provider(provider)

        GoogleGenAIInstrumentor().instrument()
        _tracer_initialized = True
        logger.info("Arize Phoenix observability tracer initialized at %s", endpoint)
    except Exception as exc:
        logger.info("Arize Phoenix tracer initialization skipped/fallback: %s", exc)


def get_tracer():
    try:
        from opentelemetry import trace
        return trace.get_tracer("ai_crm_agents")
    except Exception:
        class DummySpan:
            def __enter__(self):
                return self
            def __exit__(self, *args):
                pass
            def set_attribute(self, *args):
                pass
        class DummyTracer:
            def start_as_current_span(self, name):
                return DummySpan()
        return DummyTracer()
