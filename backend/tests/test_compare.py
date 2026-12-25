from compare import CASES, evaluate_method, keyword


def test_keyword_matches_whole_words_only():
    assert keyword("Built apps in JavaScript and C++", ["java", "javascript", "c++"]) == {"javascript", "c++"}


def test_perfect_method_scores_one():
    truth = {resume: set(have.split("|")) for resume, have, _ in CASES}
    assert evaluate_method(lambda resume, skills: truth[resume]) == (1.0, 1.0, 1.0)
