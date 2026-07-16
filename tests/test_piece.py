from game.piece import ALL_PIECES, piece_from_id, pieces_share_attribute


def test_sixteen_unique_pieces():
    assert len(ALL_PIECES) == 16
    assert len({p.id for p in ALL_PIECES}) == 16


def test_piece_from_id_roundtrip():
    for p in ALL_PIECES:
        assert piece_from_id(p.id) == p


def test_quarto_detected_on_shared_tall():
    tall = [p for p in ALL_PIECES if p.tall][:4]
    assert pieces_share_attribute(tuple(tall)) is True


def test_no_quarto_when_all_attributes_differ():
    pieces = (piece_from_id(0), piece_from_id(5), piece_from_id(10), piece_from_id(15))
    assert pieces_share_attribute(pieces) is False
