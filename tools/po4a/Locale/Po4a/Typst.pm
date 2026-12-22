# Locale::Po4a::Typst - lets po4a translate the .typ files of the Mission Book.
#
# What a translator gets to see, and what stays as it is:
#
#   * Every heading, paragraph and list item is one string. Its lines are joined.
#   * Text in [brackets] that belongs to a command is a string of its own:
#     #map("chain_link.png", caption: [MAP LAYOUT])  gives  MAP LAYOUT
#   * A command in the middle of a sentence stays in the sentence, so that the
#     translator can move it:  Pay 2~:gold: to #link(<the-hunt>)[start the hunt].
#   * Text in "quotes" inside a command (file names, addresses), comments and
#     strings without a single letter, such as  5~:gold:  are left alone.
#
# docs/typst.md explains this for translators.

package Locale::Po4a::Typst;

use 5.16.0;
use strict;
use warnings;

use parent qw(Locale::Po4a::TransTractor);
use Locale::Po4a::Common qw(wrap_mod);

sub initialize { }

sub parse {
    my $self = shift;
    my ($text, $file) = ('', undef);
    while (1) {
        my ($line, $ref) = $self->shiftline();
        last unless defined $line;
        $file //= $ref =~ s/:\d+$//r;
        $text .= $line;
    }
    $self->{typst} = { text => $text, file => $file };
    $self->pushline($self->content(0, length $text));
}

# The end of the bracket group that opens at $i, just after its closing bracket.
# $code tells whether the group holds code, where "strings" can hide brackets.
sub group_end {
    my ($self, $i) = @_;
    my $t     = \$self->{typst}{text};
    my %close = ('(' => ')', '[' => ']', '{' => '}');
    my @open;
    while ($i < length $$t) {
        my $c = substr($$t, $i, 1);
        my $code = @open && $open[-1] ne ']';
        if ($c eq '\\') { $i += 2; next }
        if ($code && $c eq '"') { $i = $self->string_end($i); next }
        if ($c eq '/' && $self->comment_at($i)) { $i = $self->line_end($i); next }
        if ($c eq '[' || ($c =~ /[({]/ && ($code || !@open))) { push @open, $close{$c} }
        elsif (!$code && $c eq '#' && substr($$t, $i) =~ /^#[a-zA-Z][\w.-]*(?=\()/) { $i = $self->group_end($i + $+[0]); next }
        elsif (@open && $c eq $open[-1]) { pop @open; return $i + 1 unless @open }
        $i++;
    }
    my $line = 1 + (substr($$t, 0, $i) =~ tr/\n//);
    die wrap_mod("po4a::typst", "%s: a bracket is opened but never closed", $self->{typst}{file});
}

sub string_end {
    my ($self, $i) = @_;
    pos($self->{typst}{text}) = $i;
    $self->{typst}{text} =~ /\G"(?:[^"\\]|\\.)*"/gcs ? pos($self->{typst}{text}) : $i + 1;
}

sub line_end {
    my ($self, $i) = @_;
    my $end = index($self->{typst}{text}, "\n", $i);
    $end < 0 ? length $self->{typst}{text} : $end;
}

# A comment starts with // at the start of a line or after a space.
sub comment_at {
    my ($self, $i) = @_;
    my $t = \$self->{typst}{text};
    substr($$t, $i, 2) eq '//' && ($i == 0 || substr($$t, $i - 1, 1) =~ /\s/);
}

# The end of the command that starts with # at $i:  #name(...)[...] <label>
sub command_end {
    my ($self, $i) = @_;
    my $t = \$self->{typst}{text};
    pos($$t) = $i;
    if ($$t =~ /\G#(?:let|set|show|import|include)\b/gc) {
        my $j = pos $$t;
        while ($j < length $$t && substr($$t, $j, 1) ne "\n") {
            my $c = substr($$t, $j, 1);
            $j = $c =~ /[\[({]/ ? $self->group_end($j) : $c eq '"' ? $self->string_end($j) : $j + 1;
        }
        return $j;
    }
    return undef unless $$t =~ /\G#[a-zA-Z][\w-]*(?:\.[a-zA-Z][\w-]*)*/gc;
    my $j = pos $$t;
    $j = $self->group_end($j) while $j < length $$t && substr($$t, $j, 1) =~ /[\[(]/;
    pos($$t) = $j;
    $j = pos $$t if $$t =~ /\G[ \t]*<[\w-]+>/gc;
    return $j;
}

# Copies code from $i to $end and translates the [text] in it.
sub code {
    my ($self, $i, $end) = @_;
    my $t   = \$self->{typst}{text};
    my $out = '';
    while ($i < $end) {
        my $c = substr($$t, $i, 1);
        my $j = $i + 1;
        if ($c eq '"') { $j = $self->string_end($i) }
        elsif ($c eq '/' && $self->comment_at($i)) { $j = $self->line_end($i) }
        elsif ($c eq '[') {
            $j = $self->group_end($i);
            $out .= '[' . $self->content($i + 1, $j - 1) . ']';
            $i = $j;
            next;
        }
        $out .= substr($$t, $i, $j - $i);
        $i = $j;
    }
    return $out;
}

# Translates text from $i to $end: headings, paragraphs, lists and commands.
sub content {
    my ($self, $i, $end) = @_;
    my $t   = \$self->{typst}{text};
    my $out = '';
    while ($i < $end) {
        pos($$t) = $i;
        if ($$t =~ /\G\s+/gc) {
            my $j = pos($$t) < $end ? pos $$t : $end;
            $out .= substr($$t, $i, $j - $i);
            $i = $j;
            next;
        }
        if ($self->comment_at($i)) {
            my $j = $self->line_end($i);
            $out .= substr($$t, $i, $j - $i);
            $i = $j;
            next;
        }
        # The mark of a heading or list item, or the bold part of  / +1: text
        if ($$t =~ m{\G(?:=+|[-+]|/ [^:\n]*:)[ ]+}gc) {
            $out .= substr($$t, $i, pos($$t) - $i);
            $i = pos $$t;
        }
        # A command that stands alone, not in a sentence.
        if (substr($$t, $i, 1) eq '#') {
            my $j = $self->command_end($i);
            if (defined $j && $self->alone($j, $end)) {
                $out .= $self->code($i, $j);
                $i = $j;
                next;
            }
        }
        my $j = $self->paragraph_end($i, $end);
        $out .= $self->text($i, $j);
        $i = $j;
    }
    return $out;
}

# Whether nothing but a new paragraph, list item or command follows.
sub alone {
    my ($self, $i, $end) = @_;
    my $rest = substr($self->{typst}{text}, $i, $end - $i);
    return $rest =~ m{^[ \t]*(?://[^\n]*)?(?:$|\n\s*(?:\n|$|\#|//|=+ |[-+] |/ ))};
}

sub paragraph_end {
    my ($self, $i, $end) = @_;
    my $t = \$self->{typst}{text};
    while ($i < $end) {
        my $c = substr($$t, $i, 1);
        if ($c eq '\\') { $i += 2; next }
        if ($c eq '#') { my $j = $self->command_end($i); $i = $j // $i + 1; next }
        if ($c eq '[') { $i = $self->group_end($i); next }
        if ($self->comment_at($i)) { $i = $self->line_end($i); next }
        if ($c eq "\n") {
            return $i if substr($$t, $i, $end - $i) =~ m{^\n[ \t]*(?:\n|$|//|\#(?:colbreak|next-column|pagebreak|v)\(|=+ |[-+] |/ [^:\n]*: )};
        }
        $i++;
    }
    return $end;
}

sub text {
    my ($self, $i, $end) = @_;
    my $source = substr($self->{typst}{text}, $i, $end - $i);
    my $line   = 1 + (substr($self->{typst}{text}, 0, $i) =~ tr/\n//);
    my ($tail) = $source =~ /(\s*)$/;

    my $string = $source;
    $string =~ s{(^|\s)//[^\n]*}{$1}g;
    $string =~ s/\s+/ /g;
    $string =~ s/^ | $//g;

    my $letters = $string =~ s/:[a-z][a-z0-9_-]*:|#[\w.-]+(?:\([^()]*\))?//gr;
    # Names of Map Tiles and the like are the same in every language.
    return $source if $letters !~ /\p{L}/ || $string =~ /^(?:(?:\\?#)?[FNSC]\d+|S|M|L|XL)$/;

    my $translated = $self->translate($string, "$self->{typst}{file}:$line", 'text', wrap => 0);
    return $source if $translated eq $string;
    $translated =~ s/\s*\n\s*/ /g;
    if (my $problem = $self->unbalanced($translated)) {
        warn wrap_mod("po4a::typst", "%s:%d: the translation has %s, so the English text is used: %s",
            $self->{typst}{file}, $line, $problem, $translated);
        return $source;
    }
    # A sentence that happens to start like a list item or a heading.
    $translated =~ s{^([-+=/]|\d+\.)(?=\s)}{\\$1};
    return $translated . $tail;
}

# Marks that a translation has to close. The text says what is wrong.
sub unbalanced {
    my ($self, $string) = @_;
    $string =~ s/\\.//g;
    $string =~ s/"[^"]*"(?=[,)])//g;
    my $depth = 0;
    for my $c ($string =~ /[\[\]]/g) {
        $depth += $c eq '[' ? 1 : -1;
        return "a ] without a [" if $depth < 0;
    }
    return "a [ without a ]" if $depth;
    return "an odd number of *" if (() = $string =~ /\*/g) % 2;
    $string =~ s/:[a-z][a-z0-9_-]*:|<[\w-]+>//g;
    return "an odd number of _" if (() = $string =~ /_/g) % 2;
    return "";
}

1;
