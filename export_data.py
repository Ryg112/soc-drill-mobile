"""Regenerate data.js from the SOC Drill desktop app's quizbank.py and lessons.py.
Usage: python export_data.py ../soc-drill"""
import json, sys, os
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else "../soc-drill")
import quizbank as q, lessons as l
data = dict(questions=q.QUESTIONS, flash=q.FLASH, lessons=l.LESSONS)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.js"), "w", encoding="utf-8") as f:
    f.write("window.DATA=" + json.dumps(data, ensure_ascii=False) + ";\n")
print(len(q.QUESTIONS), "questions,", len(q.FLASH), "flashcards,", len(l.LESSONS), "lessons")
