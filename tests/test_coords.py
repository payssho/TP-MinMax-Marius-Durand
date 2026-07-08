from game.coords import Cube, CENTER, distance, neighbors, all_cells, periphery, drift_step


def test_cube_invariant():
    c = Cube(1, -2, 1)
    assert c.q + c.r + c.s == 0


def test_distance_to_center():
    assert distance(Cube(3, 0, -3), CENTER) == 3
    assert distance(CENTER, CENTER) == 0


def test_neighbors_count():
    assert len(neighbors(CENTER)) == 6


def test_all_cells_radius_3():
    cells = all_cells(3)
    assert len(cells) == 37


def test_periphery_is_outer_ring():
    peri = periphery(3)
    assert len(peri) == 18
    assert all(distance(c, CENTER) == 3 for c in peri)


def test_drift_step_moves_toward_center():
    c = Cube(2, -1, -1)
    assert drift_step(c) == Cube(1, 0, -1)
