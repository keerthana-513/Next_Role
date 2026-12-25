from evaluate import scores


def test_scores():
    assert scores(3, 1, 1) == (0.75, 0.75, 0.75)
    assert scores(0, 0, 0) == (0.0, 0.0, 0.0)
