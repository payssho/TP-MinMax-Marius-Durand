from game.pos import Pos, WIN_LINES


def test_in_bounds():
    assert Pos(0, 0).in_bounds()
    assert Pos(3, 3).in_bounds()
    assert not Pos(4, 0).in_bounds()


def test_ten_winning_lines():
    assert len(WIN_LINES) == 10
    for line in WIN_LINES:
        assert len(line) == 4
        assert all(p.in_bounds() for p in line)


def test_main_diagonal_in_win_lines():
    diag = (Pos(0, 0), Pos(1, 1), Pos(2, 2), Pos(3, 3))
    assert diag in WIN_LINES
