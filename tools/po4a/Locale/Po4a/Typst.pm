# Locale::Po4a::Typst - lets po4a translate the .typ files of the Mission Book.
#
# What a translator gets to see, and what stays as it is:
#
#   * Every heading, paragraph and list item is one string. Its lines are joined.
#   * Text in [brackets] that belongs to a command is a string of its own:
#     #map("chain_link.png", caption: [MAP LAYOUT])  gives  MAP LAYOUT
#   * A command in the middle of a sentence stays in the sentence, so that the
#     translator can move it:  Pay 2~:gold: to #link(<the-hunt>)[start the hunt].
#   * A value that a translation can change,  per-language(20cm, "y of the map"),  gives
#     Layout: y of the map.  The translated file gets the value from the .po file in its place.
#   * Text in "quotes" inside a command (file names, addresses), comments and
#     strings without a single letter, such as  5~:gold:  are left alone.
#
# docs/typst.md explains this for translators.

package Locale::Po4a::Typst;

use 5.16.0;
use strict;
use warnings;
use Encode qw(encode);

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
        elsif ($c eq 'p' && substr($$t, $i, 13) eq 'per-language(' && substr($$t, $i - 1, 1) !~ /[\w-]/) {
            $j = $self->group_end($i + 12);
            $out .= $self->layout($i, $j);
            $i = $j;
            next;
        }
        $out .= substr($$t, $i, $j - $i);
        $i = $j;
    }
    return $out;
}

# The value that a translation has for  per-language(value, "name").
sub layout {
    my ($self, $i, $end) = @_;
    my $source = substr($self->{typst}{text}, $i, $end - $i);
    my $line   = 1 + (substr($self->{typst}{text}, 0, $i) =~ tr/\n//);
    my $where  = "$self->{typst}{file}:$line";
    my ($english, $name) = $source =~ /^per-language\(\s*(.*?),\s*"([^"]+)"\s*,?\s*\)$/s
        or die wrap_mod("po4a::typst", "%s: write per-language(value, \"name\")", $where);
    die wrap_mod("po4a::typst", "%s: two values have the name \"%s\"", $where, $name) if $self->{typst}{names}{$name}++;
    $english =~ s/\s+/ /g;
    my $string = "Layout: $name";
    my $value  = $self->translate($string, $where, 'layout', wrap => 0,
        comment => "In English: $english - write = for the same value");
    return $english if $value eq $string || $value =~ /^\s*=?\s*$/;
    return $value if is_layout($value);
    warn wrap_mod("po4a::typst", "%s: the translation has a value that can't be used, so the English one is: %s",
        $where, encode('UTF-8', $value));
    return $english;
}

# Whether a translation holds nothing but lengths, numbers, breaks and the like, or a picture.
sub is_layout {
    my ($value) = @_;
    return 1 if $value =~ m{^"[\w/.-]+"$};
    return $value =~ /^(?<value>
        -?\d+(?:\.\d+)?(?:cm|mm|pt|em|fr|%)?
        | none | auto | true | false
        | (?:colbreak|next-column|pagebreak)\((?:(?:weak|spread):[ ](?:true|false))?\)
        | [vh]\((?&value)\)
        | \((?&value)(?:,[ ]*(?&value))*,?\)
    )$/x;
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
    my ($safe, $problem) = $self->safe($translated, $string);
    if ($problem) {
        warn wrap_mod("po4a::typst", "%s:%d: the translation has %s, so the English text is used: %s",
            $self->{typst}{file}, $line, encode('UTF-8', $problem), encode('UTF-8', $translated));
        return $source;
    }
    $translated = $safe;
    # A sentence that happens to start like a list item or a heading.
    $translated =~ s{^([-+=/]|\d+\.)(?=\s)}{\\$1};
    return $translated . $tail;
}

# Makes a translation safe to put into the book, whatever signs it has. Returns the text to
# print, and what is wrong with it if it can't be printed.
#
# In plain text, the signs $ < @ # ` and // are printed as they are. Typst would read them as
# the start of something, and then stop, or print nothing.
sub safe {
    my ($self, $string, $english) = @_;
    my %names = (%{ commands() }, map { $_ => 1 } $english =~ /#([a-zA-Z][\w-]*)/g);
    my ($out, @open) = ('');
    # Plain text ends here. A command would go on with a ( or a . that follows it.
    my $stop = sub { $string =~ /\G(?=\(|\.[a-zA-Z])/ ? ';' : '' };
    pos($string) = 0;
    while (pos($string) < length $string) {
        if ($string =~ /\G\\([a-zA-Z]+)/gc) { return (undef, "\\$1, which is not Typst") }
        if ($string =~ /\G\\$/gc) { return (undef, "a \\ at its end") }
        if ($string =~ /\G(\\.|https?:\/\/[^\s\[\]()<>"]+)/gcs) { $out .= $1; next }
        if ($string =~ /\G:([a-z][a-z0-9_-]*):/gc) {
            my $name = $1;
            return (undef, "the unknown glyph :$name:")
                unless $english =~ /:\Q$name\E:/ || -e "assets/glyphs/" . $name =~ s/-\d+$//r . ".svg";
            $out .= ":$name:";
            next;
        }
        if ($string =~ /\G#([a-zA-Z][\w-]*)/gc) {
            my ($name, $next) = ($1, substr($string, pos $string, 1));
            my $called = $next eq '(' || $next eq '[';
            if (!$called && $name !~ /^(?:none|dialogue)$/ && $english !~ /#\Q$name\E(?![\w(\[-])/) { $out .= "\\#$name"; next }
            return (undef, "the unknown command #$name") if $called && !$names{$name};
            $out .= "#$name";
            if ($next eq '(') {
                return (undef, "a ( without a ) after #$name") unless $string =~ /\G(\((?:"(?:[^"\\]|\\.)*"|[^()"]|(?1))*\))/gcs;
                my $settings = $1;
                $out .= $settings;
                if (index($english, $settings) < 0) {
                    return (undef, "a link to $1, which the English text does not have") if $settings =~ /(<[^<>]*>)/;
                    return (undef, "the wrong kind of quotation marks after #$name") if $settings =~ s/"(?:[^"\\]|\\.)*"//gr =~ /[^\x00-\x7f]/;
                }
            }
            if ($string =~ /\G\[/gc) { $out .= '['; push @open, 'command' }
            else { $out .= $stop->() }
            next;
        }
        $string =~ /\G(.)/gcs;
        my $c = $1;
        if ($c =~ /[\$<@#`]/) { $out .= "\\$c" }
        elsif ($c eq '/' && $string =~ /\G([\/*])/gc) { $out .= "\\/\\$1" }
        elsif ($c eq '[') { $out .= $c; push @open, $c }
        elsif ($c eq ']') {
            return (undef, "a ] without a [") unless @open;
            my $last = pop @open;
            return (undef, "a $last that is not closed") if $last =~ /[*_]/;
            $out .= $c;
            if ($last eq 'command') {
                if ($string =~ /\G\[/gc) { $out .= '['; push @open, 'command' }
                else { $out .= $stop->() }
            }
        }
        # In the middle of a word these two are plain signs.
        elsif ($c =~ /[*_]/ && !(substr($string, 0, pos($string) - 1) =~ /[\p{L}\p{N}]$/ && $string =~ /\G(?=[\p{L}\p{N}])/)) {
            if (@open && $open[-1] eq $c) { pop @open }
            else { push @open, $c }
            $out .= $c;
        }
        else { $out .= $c }
    }
    return ($out, "") unless @open;
    return (undef, $open[-1] =~ /[*_]/ ? "a $open[-1] that is not closed" : "a [ without a ]");
}

# The commands a translator can use: all of lib/book.typ, and a few of Typst itself.
sub commands {
    state $commands = do {
        my %found = map { $_ => 1 } qw(box emph footnote h highlight linebreak link smallcaps strong sub super text underline v);
        open my $file, '<', 'lib/book.typ' or die wrap_mod("po4a::typst", "run this in the folder of the book: no lib/book.typ here");
        while (<$file>) { $found{$1} = 1 if /^#let ([a-zA-Z][\w-]*)/ }
        \%found;
    };
    return $commands;
}

1;
