from __future__ import annotations

from typing import TypedDict

try:
    from langgraph.checkpoint.memory import MemorySaver
    from langgraph.graph import END, START, StateGraph

    LANGGRAPH_AVAILABLE = True
except ImportError:
    LANGGRAPH_AVAILABLE = False


if LANGGRAPH_AVAILABLE:
    class ConversationState(TypedDict):
        messages: list[dict]


    def prepare_context(state: ConversationState) -> ConversationState:
        messages = state.get("messages", [])
        return {"messages": messages[-10:]}


    _builder = StateGraph(ConversationState)
    _builder.add_node("prepare_context", prepare_context)
    _builder.add_edge(START, "prepare_context")
    _builder.add_edge("prepare_context", END)
    _conversation_graph = _builder.compile(checkpointer=MemorySaver())
else:
    _conversation_graph = None


def prepare_conversation_context(user_id: int, history: list[dict], current_message: str) -> list[dict]:
    messages = history + [{"role": "user", "content": current_message}]
    if _conversation_graph is None:
        return messages[-10:-1]

    result = _conversation_graph.invoke(
        {"messages": messages},
        config={"configurable": {"thread_id": str(user_id)}},
    )
    prepared = result.get("messages", [])
    return prepared[:-1] if prepared else history[-10:] 
